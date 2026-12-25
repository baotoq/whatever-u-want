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
	"github.com/baotoq/whatever-u-want/internal/tiktoklink"
	"github.com/google/uuid"
)

const (
	maxBackups    = 2
	closeByMetres = 3000
	walkMetres    = 1000
)

type CloseBy struct {
	PlaceID uuid.UUID `json:"placeId"`
	Name    string    `json:"name"`
	Area    string    `json:"area"`
	MapsURL string    `json:"mapsUrl"`
	Metres  *int      `json:"metres"`
	Exact   bool      `json:"exact"`
}

type around struct {
	near, loved, others []CloseBy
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

func readCloseBy(ctx context.Context, tx *ent.Tx, row *ent.DatePlan, meal *places.Place, now time.Time) (backups []CloseBy, stop *CloseBy, err error) {
	unwanted := turnedDownIDs(row)
	if row.LockedAt != nil && row.PlaceID != nil {
		unwanted = append(unwanted, *row.PlaceID)
	}
	rows, err := tx.Place.Query().
		Where(
			place.RemovedAtIsNil(),
			place.StatusNEQ(place.StatusBlacklisted),
			place.IDNotIn(unwanted...),
			place.Not(place.HasPicksWith(pick.PickedAtGTE(startOfDay(now)))),
		).
		WithTags().
		Order(ent.Desc(place.FieldCreatedAt), ent.Desc(place.FieldID)).
		All(ctx)
	if err != nil {
		return nil, nil, err
	}
	ids := make([]uuid.UUID, 0, len(rows))
	for _, p := range rows {
		ids = append(ids, p.ID)
	}
	tastes, err := places.Tastes(ctx, tx.Client(), ids)
	if err != nil {
		return nil, nil, err
	}

	var alike, other around
	atTreat := isTreat(meal)
	for _, p := range rows {
		if tastes[p.ID].Disliked {
			continue
		}
		sort := &other
		if picker.FoodOf(p).Treat == atTreat {
			sort = &alike
		}
		sort.add(p, meal, tastes[p.ID].Loved)
	}
	backups = alike.closestFirst()
	backups = backups[:min(len(backups), maxBackups)]
	if !atTreat {
		stop = other.inTurn(now)
	}
	return backups, stop, nil
}

func isTreat(p *places.Place) bool {
	parts := []string{p.Name, p.Dishes}
	for _, t := range p.Tags {
		parts = append(parts, t.Name)
	}
	return tiktoklink.FoodOf(parts...).Treat
}

func (a *around) add(p *ent.Place, meal *places.Place, loved bool) {
	c := CloseBy{PlaceID: p.ID, Name: p.Name, Area: p.Area, MapsURL: p.MapsURL}
	at := places.PositionOf(p)
	switch {
	case at != nil && meal.Position != nil:
		if metres := int(math.Round(at.MetresTo(meal.Position.Point))); metres <= closeByMetres {
			c.Metres, c.Exact = &metres, at.Exact && meal.Position.Exact
			a.near = append(a.near, c)
		}
	case p.AreaKey == "" || p.AreaKey != textkey.Fold(meal.Area):
	case loved:
		a.loved = append(a.loved, c)
	default:
		a.others = append(a.others, c)
	}
}

func (a around) closestFirst() []CloseBy {
	near := slices.SortedStableFunc(slices.Values(a.near), func(x, y CloseBy) int { return cmp.Compare(*x.Metres, *y.Metres) })
	return slices.Concat([]CloseBy{}, near, a.loved, a.others)
}

func (a around) inTurn(now time.Time) *CloseBy {
	closest := a.closestFirst()
	if len(closest) == 0 {
		return nil
	}
	turns := closest
	if len(a.near) > 0 {
		turns = slices.DeleteFunc(slices.Clone(closest), func(c CloseBy) bool { return c.Metres == nil || *c.Metres > walkMetres })
	}
	if len(turns) == 0 {
		return &closest[0]
	}
	return &turns[weekOf(now)%len(turns)]
}

func weekOf(now time.Time) int {
	someMonday := time.Date(2026, 1, 5, 0, 0, 0, 0, places.Vietnam)
	return int(now.Sub(someMonday).Hours()) / (7 * 24)
}
