package places

import (
	"context"
	"math"
	"net/url"
	"regexp"
	"strconv"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/districts"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

type Point struct {
	Lat float64 `json:"lat"`
	Lng float64 `json:"lng"`
}

func (p Point) inVietnam() bool {
	return p.Lat >= 8 && p.Lat <= 24 && p.Lng >= 102 && p.Lng <= 110
}

func (p Point) MetresTo(q Point) float64 {
	const earthRadius, rad = 6_371_000, math.Pi / 180
	h := math.Pow(math.Sin((q.Lat-p.Lat)*rad/2), 2) +
		math.Cos(p.Lat*rad)*math.Cos(q.Lat*rad)*math.Pow(math.Sin((q.Lng-p.Lng)*rad/2), 2)
	return 2 * earthRadius * math.Asin(math.Sqrt(h))
}

type Position struct {
	Point
	Exact bool          `json:"exact"`
	By    *auth.Partner `json:"by"`
}

type storedPosition struct {
	lat, lng *float64
	source   *place.PositionSource
	by       *int
}

var pointInURL = regexp.MustCompile(`!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)`)

func pointFromURL(link string) *Point {
	if unescaped, err := url.QueryUnescape(link); err == nil {
		link = unescaped
	}
	m := pointInURL.FindStringSubmatch(link)
	if m == nil {
		return nil
	}
	lat, err1 := strconv.ParseFloat(m[1], 64)
	lng, err2 := strconv.ParseFloat(m[2], 64)
	if p := (Point{Lat: lat, Lng: lng}); err1 == nil && err2 == nil && p.inVietnam() {
		return &p
	}
	return nil
}

func positionAt(p Point, source place.PositionSource, by *int) storedPosition {
	return storedPosition{lat: &p.Lat, lng: &p.Lng, source: &source, by: by}
}

func positionFromLink(f fields, rejectedLink string) storedPosition {
	if f.mapsURL == "" || f.mapsURL == rejectedLink {
		return storedPosition{}
	}
	if f.linkPoint != nil {
		return positionAt(*f.linkPoint, place.PositionSourceLink, nil)
	}
	if lat, lng, ok := districts.FromPlaceID(f.mapsPlaceID, f.area); ok {
		return positionAt(Point{Lat: lat, Lng: lng}, place.PositionSourcePlaceID, nil)
	}
	return storedPosition{}
}

func positionAfterUpdate(cur *ent.Place, f fields, dropPartners bool) (storedPosition, bool) {
	linkChanged := f.mapsURL != cur.MapsURL
	switch {
	case cur.PositionSource != nil && *cur.PositionSource == place.PositionSourcePartner:
		if !linkChanged || !dropPartners {
			return storedPosition{}, false
		}
	case cur.PositionSource != nil && !linkChanged:
		if f.linkPoint == nil {
			return storedPosition{}, false
		}
	}
	return positionFromLink(f, cur.PositionRejected), true
}

func (s storedPosition) apply(u *ent.PlaceUpdateOne) {
	if s.source == nil {
		u.ClearLat().ClearLng().ClearPositionSource().ClearPositionBy()
		return
	}
	u.SetFillChecked(false)
	u.SetLat(*s.lat).SetLng(*s.lng).SetPositionSource(*s.source)
	if s.by != nil {
		u.SetPositionBy(*s.by)
	} else {
		u.ClearPositionBy()
	}
}

func SetPosition(ctx context.Context, client *ent.Client, partnerID int, rawID string, p Point, now time.Time) (*Place, error) {
	if !p.inVietnam() {
		return nil, httpx.FieldErrors{"position": "invalid"}
	}
	return mutate(ctx, client, rawID, now, func(tx *ent.Tx, cur *ent.Place) error {
		u := tx.Place.UpdateOneID(cur.ID)
		positionAt(p, place.PositionSourcePartner, &partnerID).apply(u)
		return u.Exec(ctx)
	})
}

func DropPosition(ctx context.Context, client *ent.Client, rawID string, now time.Time) (*Place, error) {
	return mutate(ctx, client, rawID, now, func(tx *ent.Tx, cur *ent.Place) error {
		if cur.PositionSource == nil {
			return nil
		}
		u := tx.Place.UpdateOneID(cur.ID)
		storedPosition{}.apply(u)
		if *cur.PositionSource != place.PositionSourcePartner {
			u.SetPositionRejected(cur.MapsURL)
		}
		return u.Exec(ctx)
	})
}

func FillPosition(ctx context.Context, client *ent.Client, rawID, link string, found *Point, mapsPlaceID string, now time.Time) (*Place, error) {
	return mutate(ctx, client, rawID, now, func(tx *ent.Tx, cur *ent.Place) error {
		if cur.PositionSource != nil || cur.MapsURL != link {
			return nil
		}
		if found != nil && !found.inVietnam() {
			found = nil
		}
		f := fields{mapsURL: cur.MapsURL, mapsPlaceID: mapsPlaceID, area: cur.Area, linkPoint: found}
		pos := positionFromLink(f, cur.PositionRejected)
		if pos.source == nil {
			return nil
		}
		u := tx.Place.UpdateOneID(cur.ID)
		pos.apply(u)
		return u.Exec(ctx)
	})
}

func PositionOf(p *ent.Place) *Position {
	if p.PositionSource == nil || p.Lat == nil || p.Lng == nil {
		return nil
	}
	out := &Position{
		Point: Point{Lat: *p.Lat, Lng: *p.Lng},
		Exact: *p.PositionSource != place.PositionSourcePlaceID,
	}
	if p.Edges.Positioner != nil {
		by := partnerRef(p.Edges.Positioner)
		out.By = &by
	}
	return out
}
