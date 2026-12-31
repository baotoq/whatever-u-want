package autofill

import (
	"context"
	"slices"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/predicate"
	"github.com/baotoq/whatever-u-want/ent/tag"
	"github.com/baotoq/whatever-u-want/internal/districts"
	"github.com/baotoq/whatever-u-want/internal/mapslink"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/textkey"
	"github.com/baotoq/whatever-u-want/internal/tiktoklink"
)

const batch = 50

func Run(ctx context.Context, client *ent.Client) (filled int, err error) {
	waiting := []predicate.Place{place.FillChecked(false), place.RemovedAtIsNil()}
	if some, err := client.Place.Query().Where(waiting...).Exist(ctx); err != nil || !some {
		return 0, err
	}
	tx, err := client.Tx(ctx)
	if err != nil {
		return 0, err
	}
	defer func() { _ = tx.Rollback() }()

	rows, err := tx.Place.Query().
		Where(waiting...).
		Order(ent.Asc(place.FieldID)).
		Limit(batch).
		ForUpdate().
		All(ctx)
	if err != nil {
		return 0, err
	}
	existing, err := tx.Tag.Query().Where(tag.KindEQ(tag.KindFood)).Order(ent.Asc(tag.FieldNameKey)).All(ctx)
	if err != nil {
		return 0, err
	}
	for _, p := range rows {
		changed, err := fill(ctx, tx, p, existing)
		if err != nil {
			return 0, err
		}
		if changed {
			filled++
		}
	}
	return filled, tx.Commit()
}

func fill(ctx context.Context, tx *ent.Tx, p *ent.Place, existing []*ent.Tag) (bool, error) {
	names := make([]string, len(existing))
	for i, t := range existing {
		names[i] = t.Name
	}
	found, district := tiktoklink.FromPlace([]string{p.Name, p.Dishes, p.Note}, names)
	u := tx.Place.UpdateOne(p).SetFillChecked(true)
	changed := false

	// The word lists are about food.
	if p.Kind == place.KindFood && p.TagsFill == place.TagsFillOpen && len(found) > 0 {
		tagged, err := p.QueryTags().Exist(ctx)
		if err != nil {
			return false, err
		}
		if !tagged {
			for i, t := range existing {
				if slices.Contains(found, names[i]) {
					u.AddTags(t)
				}
			}
			u.SetTagsFill(place.TagsFillFilled)
			changed = true
		}
	}
	if p.AreaFill == place.AreaFillOpen && p.Area == "" {
		if located := locate(p); located != "" {
			district = located
		}
		if district != "" {
			area, err := places.ExistingArea(ctx, tx.Client(), district)
			if err != nil {
				return false, err
			}
			u.SetArea(area).SetAreaKey(textkey.Fold(area)).SetAreaFill(place.AreaFillFilled)
			changed = true
		}
	}
	return changed, u.Exec(ctx)
}

func locate(p *ent.Place) string {
	if p.PositionSource != nil && *p.PositionSource != place.PositionSourcePlaceID && p.Lat != nil && p.Lng != nil {
		if name, ok := districts.ByPoint(*p.Lat, *p.Lng); ok {
			return name
		}
	}
	link, ok := mapslink.Extract(p.MapsURL)
	if !ok {
		return ""
	}
	name, _ := districts.ByAddress(mapslink.Parse(link).Address)
	return name
}
