package places

import (
	"cmp"
	"context"
	"net/url"
	"slices"
	"time"
	"unicode/utf8"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/branch"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/predicate"
	"github.com/baotoq/whatever-u-want/ent/tag"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/tags"
	"github.com/baotoq/whatever-u-want/internal/textkey"
	"github.com/google/uuid"
)

const maxQueryLen = 100

type Filter struct {
	// Kind is food when empty.
	Kind               place.Kind
	Statuses           []place.Status
	TagKeys            []string
	AreaKey            string
	PriceBands         []place.PriceBand
	QueryKey           string
	IncludeBlacklisted bool
	Regulars           bool
	Within             []uuid.UUID
}

func ParseFilter(q url.Values) (Filter, error) {
	errs := httpx.FieldErrors{}
	var f Filter

	kind, err := ParseKind(q.Get("kind"))
	if err != nil {
		errs["kind"] = "invalid"
	}
	f.Kind = kind
	for _, s := range q["status"] {
		st := place.Status(s)
		if place.StatusValidator(st) != nil {
			errs["status"] = "invalid"
			break
		}
		f.Statuses = append(f.Statuses, st)
	}
	for _, raw := range q["tag"] {
		_, key, code := tags.NormalizeName(raw)
		if code != "" {
			errs["tag"] = "invalid"
			break
		}
		f.TagKeys = append(f.TagKeys, key)
	}
	for _, p := range q["price"] {
		band := place.PriceBand(p)
		if place.PriceBandValidator(band) != nil {
			errs["price"] = "invalid"
			break
		}
		f.PriceBands = append(f.PriceBands, band)
	}
	if area := q.Get("area"); utf8.RuneCountInString(area) > maxAreaLen {
		errs["area"] = "too_long"
	} else {
		f.AreaKey = textkey.Fold(area)
	}
	if search := q.Get("q"); utf8.RuneCountInString(search) > maxQueryLen {
		errs["q"] = "too_long"
	} else {
		f.QueryKey = textkey.Fold(search)
	}
	switch q.Get("includeBlacklisted") {
	case "", "false":
	case "true":
		f.IncludeBlacklisted = true
	default:
		errs["includeBlacklisted"] = "invalid"
	}
	switch q.Get("regular") {
	case "", "false":
	case "true":
		f.Regulars = true
	default:
		errs["regular"] = "invalid"
	}

	if len(errs) > 0 {
		return Filter{}, errs
	}
	return f, nil
}

func List(ctx context.Context, client *ent.Client, f Filter) ([]Place, error) {
	rows, err := withEdges(client.Place.Query()).
		Where(filterPredicates(f)...).
		Order(ent.Desc(place.FieldCreatedAt), ent.Desc(place.FieldID)).
		All(ctx)
	if err != nil {
		return nil, err
	}
	items := make([]Place, 0, len(rows))
	for _, p := range rows {
		items = append(items, toPlace(p))
	}
	return items, addPictures(ctx, client, items)
}

// ParseKind reads the kind of place asked for; food when none is.
func ParseKind(raw string) (place.Kind, error) {
	if raw == "" {
		return place.KindFood, nil
	}
	kind := place.Kind(raw)
	return kind, place.KindValidator(kind)
}

type Eligible struct {
	ID        uuid.UUID    `json:"id"`
	Status    place.Status `json:"status"`
	CreatedAt time.Time    `json:"created_at"`
}

func EligiblePlaces(ctx context.Context, client *ent.Client, f Filter, exclude []uuid.UUID) (pool, remaining []Eligible, err error) {
	f.Kind = place.KindFood
	f.IncludeBlacklisted = false
	preds := append(filterPredicates(f), place.StatusNEQ(place.StatusBlacklisted))
	err = client.Place.Query().
		Where(preds...).
		Select(place.FieldID, place.FieldStatus, place.FieldCreatedAt).
		Scan(ctx, &pool)
	if err != nil {
		return nil, nil, err
	}
	remaining = slices.DeleteFunc(slices.Clone(pool), func(e Eligible) bool {
		return slices.Contains(exclude, e.ID)
	})
	return pool, remaining, nil
}

func filterPredicates(f Filter) []predicate.Place {
	preds := []predicate.Place{place.RemovedAtIsNil(), place.KindEQ(cmp.Or(f.Kind, place.KindFood))}
	switch {
	case len(f.Statuses) > 0 && f.Regulars:
		preds = append(preds, place.Or(place.StatusIn(f.Statuses...), regulars()))
	case len(f.Statuses) > 0:
		preds = append(preds, place.StatusIn(f.Statuses...))
	case f.Regulars:
		preds = append(preds, regulars())
	case !f.IncludeBlacklisted:
		preds = append(preds, place.StatusNEQ(place.StatusBlacklisted))
	}
	for _, key := range f.TagKeys {
		preds = append(preds, place.HasTagsWith(tag.NameKey(key)))
	}
	if f.AreaKey != "" {
		preds = append(preds, place.Or(place.AreaKey(f.AreaKey), place.HasBranchesWith(branch.AreaKey(f.AreaKey))))
	}
	if len(f.PriceBands) > 0 {
		preds = append(preds, place.PriceBandIn(withOldTopBand(f.PriceBands)...))
	}
	if f.Within != nil {
		preds = append(preds, place.IDIn(f.Within...))
	}
	if f.QueryKey != "" {
		preds = append(preds, place.Or(place.NameKeyContains(f.QueryKey), place.DishesKeyContains(f.QueryKey)))
	}
	return preds
}

func regulars() predicate.Place {
	return place.And(place.Regular(true), place.StatusNEQ(place.StatusBlacklisted))
}

// withOldTopBand adds over_500k when a band above 500k is asked for: places saved before those
// bands existed may belong to any of them.
func withOldTopBand(bands []place.PriceBand) []place.PriceBand {
	for _, b := range bands {
		switch b {
		case place.PriceBandFrom500kTo1m, place.PriceBandFrom1mTo2m, place.PriceBandOver2m:
			return append(slices.Clone(bands), place.PriceBandOver500k)
		}
	}
	return bands
}
