package today

import (
	"context"
	"database/sql"
	"errors"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/dateplan"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/schema"
	"github.com/baotoq/whatever-u-want/internal/places"
)

const (
	planID      = 1
	daysAhead   = 7
	habitWindow = 8 * 7 * 24 * time.Hour
	lunchFrom   = 10
	lunchUntil  = 14
)

var eaten = pick.OutcomeIn(pick.OutcomeMarked, pick.OutcomeKept)

type habit struct {
	known   bool
	weekday time.Weekday
	meal    dateplan.Meal
}

func readHabit(ctx context.Context, client *ent.Client, now time.Time) (habit, error) {
	meals, err := client.Pick.Query().
		Where(eaten, pick.PickedAtGT(now.Add(-habitWindow))).
		Order(ent.Desc(pick.FieldPickedAt)).
		All(ctx)
	if err != nil {
		return habit{}, err
	}
	return habitOf(meals), nil
}

func habitOf(newestFirst []*ent.Pick) habit {
	if len(newestFirst) == 0 {
		return habit{meal: dateplan.DefaultMeal}
	}
	weekdays := make([]time.Weekday, 0, len(newestFirst))
	meals := make([]dateplan.Meal, 0, len(newestFirst))
	for _, p := range newestFirst {
		weekdays = append(weekdays, p.PickedAt.In(places.Vietnam).Weekday())
		meals = append(meals, mealOf(p))
	}
	return habit{known: true, weekday: mostCommon(weekdays), meal: mostCommon(meals)}
}

func mostCommon[T comparable](newestFirst []T) T {
	counts := map[T]int{}
	for _, v := range newestFirst {
		counts[v]++
	}
	best := newestFirst[0]
	for _, v := range newestFirst {
		if counts[v] > counts[best] {
			best = v
		}
	}
	return best
}

func mealOf(p *ent.Pick) dateplan.Meal {
	if p.Meal != nil {
		return dateplan.Meal(*p.Meal)
	}
	if h := p.PickedAt.In(places.Vietnam).Hour(); h >= lunchFrom && h < lunchUntil {
		return dateplan.MealLunch
	}
	return dateplan.MealDinner
}

func openPlan(ctx context.Context, tx *ent.Tx, now time.Time) (*ent.DatePlan, error) {
	err := tx.DatePlan.Create().
		SetID(planID).
		SetStartedOn(dayOf(now)).
		OnConflictColumns(dateplan.FieldID).
		DoNothing().
		Exec(ctx)
	created := err == nil
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return nil, err
	}
	row, err := tx.DatePlan.Query().Where(dateplan.ID(planID)).ForUpdate().Only(ctx)
	if err != nil {
		return nil, err
	}
	over := created
	if !created {
		if over, err = isOver(ctx, tx, row, now); err != nil {
			return nil, err
		}
	}
	if over {
		return startPlan(ctx, tx, row, now)
	}
	return dropLostPlace(ctx, tx, row)
}

func isOver(ctx context.Context, tx *ent.Tx, row *ent.DatePlan, now time.Time) (bool, error) {
	started, err := parseDay(row.StartedOn)
	if err != nil {
		return false, err
	}
	day := started
	if row.Day != nil {
		if day, err = parseDay(*row.Day); err != nil {
			return false, err
		}
	}
	today := startOfDay(now)
	if today.After(sundayOf(day)) {
		return true, nil
	}
	itsMeal := pick.PickedAtGTE(day)
	if row.PlaceID != nil {
		itsMeal = pick.Or(itsMeal, pick.And(pick.PlaceID(*row.PlaceID), pick.PickedAtGTE(started)))
	}
	return tx.Pick.Query().Where(eaten, itsMeal, pick.PickedAtLT(today)).Exist(ctx)
}

func startPlan(ctx context.Context, tx *ent.Tx, row *ent.DatePlan, now time.Time) (*ent.DatePlan, error) {
	usual, err := readHabit(ctx, tx.Client(), now)
	if err != nil {
		return nil, err
	}
	if err := places.DropOldTurnDowns(ctx, tx.Client(), now); err != nil {
		return nil, err
	}
	u := tx.DatePlan.UpdateOne(row).
		SetStartedOn(dayOf(now)).
		SetTurnedDown([]schema.TurnedDown{}).
		SetMeal(usual.meal).
		ClearPlaceID().
		ClearLockedBy().
		ClearLockedAt()
	if usual.known {
		u.SetDay(dayOf(nextOn(now, usual.weekday)))
	} else {
		u.ClearDay()
	}
	return u.Save(ctx)
}

func dropLostPlace(ctx context.Context, tx *ent.Tx, row *ent.DatePlan) (*ent.DatePlan, error) {
	if row.PlaceID == nil {
		return row, nil
	}
	there, err := tx.Place.Query().
		Where(place.ID(*row.PlaceID), place.RemovedAtIsNil(), place.StatusNEQ(place.StatusBlacklisted)).
		Exist(ctx)
	if err != nil || there {
		return row, err
	}
	return tx.DatePlan.UpdateOne(row).ClearPlaceID().ClearLockedBy().ClearLockedAt().Save(ctx)
}

func plannedDay(row *ent.DatePlan, now time.Time) string {
	if row.Day == nil {
		return ""
	}
	return max(*row.Day, dayOf(now))
}

func dayOf(t time.Time) string {
	return t.In(places.Vietnam).Format(time.DateOnly)
}

func parseDay(day string) (time.Time, error) {
	return time.ParseInLocation(time.DateOnly, day, places.Vietnam)
}

func startOfDay(t time.Time) time.Time {
	local := t.In(places.Vietnam)
	return time.Date(local.Year(), local.Month(), local.Day(), 0, 0, 0, 0, places.Vietnam)
}

func sundayOf(day time.Time) time.Time {
	return nextOn(day, time.Sunday)
}

func nextOn(t time.Time, weekday time.Weekday) time.Time {
	day := startOfDay(t)
	return day.AddDate(0, 0, (int(weekday)-int(day.Weekday())+7)%7)
}
