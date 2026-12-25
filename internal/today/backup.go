package today

import (
	"cmp"
	"context"
	"math"
	"slices"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/picker"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/textkey"
	"github.com/google/uuid"
)

const (
	maxBackups   = 2
	backupMetres = 3000
)

type Backup struct {
	PlaceID uuid.UUID `json:"placeId"`
	Name    string    `json:"name"`
	Area    string    `json:"area"`
	Metres  *int      `json:"metres"`
	Exact   bool      `json:"exact"`
}

func Switch(ctx context.Context, client *ent.Client, partner auth.Partner, rawPickID, rawPlaceID string, now time.Time) (State, error) {
	return withPlan(ctx, client, now, func(tx *ent.Tx, _ *ent.DatePlan, meal *picker.Pick) error {
		if meal == nil || meal.ID.String() != rawPickID {
			return nil
		}
		_, err := picker.LockIn(ctx, tx, partner, rawPlaceID, meal.Meal, now)
		return err
	})
}

func readBackups(ctx context.Context, tx *ent.Tx, row *ent.DatePlan, meal *places.Place, now time.Time) ([]Backup, error) {
	unwanted := turnedDownIDs(row)
	if row.LockedAt != nil && row.PlaceID != nil {
		unwanted = append(unwanted, *row.PlaceID)
	}
	q := tx.Place.Query().
		Where(
			place.RemovedAtIsNil(),
			place.StatusNEQ(place.StatusBlacklisted),
			place.IDNotIn(unwanted...),
			place.Not(place.HasPicksWith(pick.PickedAtGTE(startOfDay(now)))),
		).
		Order(ent.Desc(place.FieldCreatedAt), ent.Desc(place.FieldID))
	q.Select(place.FieldID, place.FieldName, place.FieldArea, place.FieldAreaKey, place.FieldLat, place.FieldLng, place.FieldPositionSource)
	rows, err := q.All(ctx)
	if err != nil {
		return nil, err
	}
	ids := make([]uuid.UUID, 0, len(rows))
	for _, p := range rows {
		ids = append(ids, p.ID)
	}
	tastes, err := places.Tastes(ctx, tx.Client(), ids)
	if err != nil {
		return nil, err
	}

	area := textkey.Fold(meal.Area)
	var near, loved, others []Backup
	for _, p := range rows {
		taste := tastes[p.ID]
		if taste.Disliked {
			continue
		}
		b := Backup{PlaceID: p.ID, Name: p.Name, Area: p.Area}
		at := places.PositionOf(p)
		switch {
		case at != nil && meal.Position != nil:
			if metres := int(math.Round(at.MetresTo(meal.Position.Point))); metres <= backupMetres {
				b.Metres, b.Exact = &metres, at.Exact && meal.Position.Exact
				near = append(near, b)
			}
		case area == "" || p.AreaKey != area:
		case taste.Loved:
			loved = append(loved, b)
		default:
			others = append(others, b)
		}
	}
	slices.SortStableFunc(near, func(a, b Backup) int { return cmp.Compare(*a.Metres, *b.Metres) })
	found := slices.Concat([]Backup{}, near, loved, others)
	return found[:min(len(found), maxBackups)], nil
}
