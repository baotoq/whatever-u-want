package mapslink

import (
	"context"
	"net/url"
	"regexp"
	"strings"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/districts"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/redirect"
	"github.com/baotoq/whatever-u-want/internal/quota"
	"github.com/baotoq/whatever-u-want/internal/textkey"
	"github.com/google/uuid"
)

const Budget = 4500 * time.Millisecond

const (
	ReasonNotMaps     = "not_maps"
	ReasonNotAPlace   = "not_a_place"
	ReasonUnreachable = "unreachable"
	ReasonOutsideArea = "outside_area"
)

var coveredArea = regexp.MustCompile(`ho chi minh|hcm|sai gon|saigon|thu duc|da lat|dalat`)

type LinkResolver interface {
	Resolve(ctx context.Context, link string) (string, error)
}

type AddressGeocoder interface {
	Search(ctx context.Context, address []string) (lat, lng float64, ok bool, err error)
}

type Deps struct {
	Resolver LinkResolver
	Geocoder AddressGeocoder
}

func NewResolver() *redirect.Resolver {
	return redirect.New(IsMapsURL, isShort)
}

type Result struct {
	Link        *string            `json:"link"`
	Name        *string            `json:"name"`
	Area        *string            `json:"area"`
	MapsPlaceID *string            `json:"mapsPlaceId"`
	Position    *places.Point      `json:"position"`
	Matches     []places.LinkMatch `json:"matches"`
	Reason      *string            `json:"reason"`
}

func Lookup(ctx context.Context, client *ent.Client, deps Deps, partnerID int, text string, editing *uuid.UUID, now time.Time) (Result, error) {
	res := Result{Matches: []places.LinkMatch{}}
	link, ok := Extract(text)
	if !ok {
		return res.because(ReasonNotMaps), nil
	}
	res.Link = &link

	network, cancel := context.WithTimeout(ctx, Budget)
	defer cancel()
	charged := false
	charge := func() error {
		if charged {
			return nil
		}
		charged = true
		return quota.Charge(ctx, client, partnerID, now)
	}

	final := link
	if u, _ := url.Parse(link); isShort(u) {
		if err := charge(); err != nil {
			return Result{}, err
		}
		resolved, err := deps.Resolver.Resolve(network, link)
		if err != nil {
			return res.because(ReasonUnreachable), nil
		}
		final = resolved
	}

	target := Parse(final)
	if !target.IsPlace() {
		return res.because(ReasonNotAPlace), nil
	}
	res.Position = target.point()
	if target.Name != "" {
		res.Name = &target.Name
	}

	area, outside, err := findArea(network, deps, target, charge)
	if err != nil {
		return Result{}, err
	}
	if area != "" {
		existing, err := places.ExistingArea(ctx, client, area)
		if err != nil {
			return Result{}, err
		}
		res.Area = &existing
	} else if outside {
		res = res.because(ReasonOutsideArea)
	}

	if target.PlaceID != "" {
		res.MapsPlaceID = &target.PlaceID
		matches, err := places.MapsMatches(ctx, client, target.PlaceID, editing, now)
		if err != nil {
			return Result{}, err
		}
		res.Matches = matches
	}
	return res, nil
}

func findArea(network context.Context, deps Deps, t Target, charge func() error) (area string, outside bool, err error) {
	if t.HasPoint {
		name, ok := districts.ByPoint(t.Lat, t.Lng)
		return name, !ok, nil
	}
	if name, ok := districts.ByAddress(t.Address); ok {
		return name, false, nil
	}
	if !coveredArea.MatchString(textkey.Fold(strings.Join(t.Address, ", "))) {
		return "", true, nil
	}
	if err := charge(); err != nil {
		return "", false, err
	}
	lat, lng, found, err := deps.Geocoder.Search(network, t.Address)
	if err != nil || !found {
		return "", false, nil
	}
	name, ok := districts.ByPoint(lat, lng)
	return name, !ok, nil
}

func (r Result) because(reason string) Result {
	r.Reason = &reason
	return r
}
