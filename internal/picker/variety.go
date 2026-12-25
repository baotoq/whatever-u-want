package picker

import (
	"context"
	"slices"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/tiktoklink"
	"github.com/google/uuid"
)

const (
	varietyMeals  = 3
	varietyWindow = 8 * 7 * 24 * time.Hour
)

type eatenKinds struct {
	last, before []string
}

func (e eatenKinds) sharedWith(f tiktoklink.Food) (last, before bool) {
	in := func(eaten []string) bool {
		return slices.ContainsFunc(f.Kinds, func(kind string) bool { return slices.Contains(eaten, kind) })
	}
	return in(e.last), in(e.before)
}

func readEatenKinds(ctx context.Context, client *ent.Client, now time.Time) (eatenKinds, error) {
	meals, err := client.Pick.Query().
		Where(pick.OutcomeIn(pick.OutcomeMarked, pick.OutcomeKept), pick.PickedAtGT(now.Add(-varietyWindow))).
		Order(ent.Desc(pick.FieldPickedAt), ent.Desc(pick.FieldID)).
		Limit(varietyMeals).
		WithPlace(func(q *ent.PlaceQuery) { q.WithTags() }).
		All(ctx)
	if err != nil {
		return eatenKinds{}, err
	}
	var e eatenKinds
	for i, m := range meals {
		kinds := FoodOf(m.Edges.Place).Kinds
		if i == 0 {
			e.last = kinds
		} else {
			e.before = append(e.before, kinds...)
		}
	}
	return e, nil
}

func readFood(ctx context.Context, client *ent.Client, ids []uuid.UUID) (map[uuid.UUID]tiktoklink.Food, error) {
	q := client.Place.Query().Where(place.IDIn(ids...)).WithTags()
	q.Select(place.FieldID, place.FieldName, place.FieldDishes)
	rows, err := q.All(ctx)
	if err != nil {
		return nil, err
	}
	food := make(map[uuid.UUID]tiktoklink.Food, len(rows))
	for _, p := range rows {
		food[p.ID] = FoodOf(p)
	}
	return food, nil
}

func FoodOf(p *ent.Place) tiktoklink.Food {
	parts := []string{p.Name, p.Dishes}
	for _, t := range p.Edges.Tags {
		parts = append(parts, t.Name)
	}
	return tiktoklink.FoodOf(parts...)
}

func suits(f tiktoklink.Food, meal pick.Meal) int {
	fits, other := f.Dinner, f.Lunch
	if meal == pick.MealLunch {
		fits, other = other, fits
	}
	switch {
	case meal == "" || fits == other:
		return 0
	case fits:
		return 1
	default:
		return -1
	}
}
