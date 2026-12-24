package today

import (
	"context"
	"errors"
	"sync"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/picker"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

var (
	noon = time.Date(2026, 12, 22, 12, 0, 0, 0, places.Vietnam)
	anh  = auth.Partner{ID: 1, DisplayName: "Anh"}
	em   = auth.Partner{ID: 2, DisplayName: "Em"}
)

func setup(t *testing.T) *ent.Client {
	t.Helper()
	client := dbtest.New(t)
	for _, p := range []auth.Partner{anh, em} {
		client.Partner.Create().SetID(p.ID).SetDisplayName(p.DisplayName).SetPasscodeHash("unused").ExecX(context.Background())
	}
	return client
}

func addPlace(client *ent.Client, name string, status place.Status) uuid.UUID {
	return client.Place.Create().SetName(name).SetNameKey(name).SetStatus(status).SetCreatedBy(1).SetUpdatedBy(1).
		SetCreatedAt(noon).SaveX(context.Background()).ID
}

func must(t *testing.T) func(State, error) State {
	return func(s State, err error) State {
		t.Helper()
		if err != nil {
			t.Fatal(err)
		}
		return s
	}
}

func lockedFor(t *testing.T, client *ent.Client, partner auth.Partner, day string) State {
	t.Helper()
	shown := opened(t, client, noon).Suggestion
	return must(t)(Lock(context.Background(), client, partner, shown.ID.String(), When{Day: day}, noon))
}

func TestThePlaceStaysUntilTheDate(t *testing.T) {
	// Arrange
	client := setup(t)
	for _, name := range []string{"a", "b", "c", "d", "e", "f", "g", "h"} {
		addPlace(client, name, place.StatusWantToTry)
	}
	first := opened(t, client, noon)

	// Act and Assert
	for day := range 6 {
		if again := opened(t, client, noon.AddDate(0, 0, day)); again.Suggestion.ID != first.Suggestion.ID {
			t.Fatalf("after %d days the place changed from %s to %s", day, first.Suggestion.Name, again.Suggestion.Name)
		}
	}
}

func TestTwoTapsOnTheSamePlaceCountOnce(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	for _, name := range []string{"a", "b", "c"} {
		addPlace(client, name, place.StatusWantToTry)
	}
	shown := opened(t, client, noon).Suggestion.ID.String()

	// Act
	var wg sync.WaitGroup
	errs := make(chan error, 2)
	for _, partner := range []auth.Partner{anh, em} {
		wg.Go(func() {
			_, err := Change(ctx, client, partner, shown, noon)
			errs <- err
		})
	}
	wg.Wait()
	close(errs)

	// Assert
	for err := range errs {
		if err != nil {
			t.Fatal(err)
		}
	}
	if row := client.DatePlan.Query().OnlyX(ctx); len(row.TurnedDown) != 1 || row.PlaceID.String() == shown {
		t.Errorf("row = %+v, want one place turned down", row)
	}
}

func TestTurningEverythingDownOffersToStartOver(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := addPlace(client, "a", place.StatusWantToTry)
	addPlace(client, "b", place.StatusBeenThere)
	addPlace(client, "chê", place.StatusBlacklisted)
	first := opened(t, client, noon).Suggestion

	// Act
	second := must(t)(Change(ctx, client, em, first.ID.String(), noon))
	last := must(t)(Change(ctx, client, anh, second.Suggestion.ID.String(), noon.AddDate(0, 0, 1)))
	before, err1 := places.DaysTurnedDown(ctx, client, []uuid.UUID{id}, noon.AddDate(0, 0, 1))
	fresh := must(t)(Restart(ctx, client, noon.AddDate(0, 0, 2)))
	after, err2 := places.DaysTurnedDown(ctx, client, []uuid.UUID{id}, noon.AddDate(0, 0, 2))

	// Assert
	if err := errors.Join(err1, err2); err != nil {
		t.Fatal(err)
	}
	if second.TurnedDown.Name != first.Name || second.TurnedDown.By != em {
		t.Errorf("turned down = %+v", second.TurnedDown)
	}
	if last.Suggestion != nil || !last.Exhausted {
		t.Errorf("last = %+v, want nothing left", last)
	}
	if fresh.Suggestion == nil || fresh.Exhausted || fresh.TurnedDown != nil || before[id] != 1 || after[id] != 0 {
		t.Errorf("fresh = %+v, days turned down %d then %d; want a place, 1 and 0", fresh, before[id], after[id])
	}
}

func TestLockingInForTodayTwiceCreatesOneMeal(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	addPlace(client, "a", place.StatusWantToTry)
	shown := opened(t, client, noon).Suggestion.ID.String()

	// Act
	var wg sync.WaitGroup
	states := make(chan State, 2)
	for _, partner := range []auth.Partner{anh, em} {
		wg.Go(func() {
			s, err := Lock(ctx, client, partner, shown, When{Day: "2026-12-22"}, noon)
			if err != nil {
				t.Error(err)
			}
			states <- s
		})
	}
	wg.Wait()
	close(states)

	// Assert
	picked := client.Pick.Query().OnlyX(ctx)
	for s := range states {
		if s.Pick == nil || s.Pick.ID != picked.ID || s.Suggestion != nil {
			t.Errorf("state = %+v, want the one meal", s)
		}
	}
}

func TestLockingInNeedsADayWithinAWeek(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	addPlace(client, "a", place.StatusWantToTry)
	shown := opened(t, client, noon).Suggestion.ID.String()

	for day, want := range map[string]string{
		"":           "required",
		"2026-12-21": "invalid",
		"2026-12-29": "invalid",
		"Saturday":   "invalid",
	} {
		// Act
		_, err := Lock(ctx, client, anh, shown, When{Day: day}, noon)

		// Assert
		var fields httpx.FieldErrors
		if !errors.As(err, &fields) || fields["day"] != want {
			t.Errorf("day %q: %v, want %s", day, err, want)
		}
	}
	if s := must(t)(Lock(ctx, client, anh, shown, When{Day: "2026-12-28"}, noon)); s.Plan.LockedBy == nil {
		t.Errorf("the 7th day was refused: %+v", s.Plan)
	}
}

func TestLockedInAheadBecomesTheMealOfItsDay(t *testing.T) {
	saturday, sunday := noon.AddDate(0, 0, 4), noon.AddDate(0, 0, 5)
	for name, days := range map[string][]time.Time{
		"opened on the day":    {saturday, sunday},
		"opened the day after": {sunday},
	} {
		t.Run(name, func(t *testing.T) {
			// Arrange
			client := setup(t)
			ctx := context.Background()
			id := addPlace(client, "a", place.StatusWantToTry)

			// Act
			ahead := lockedFor(t, client, em, "2026-12-26")

			// Assert
			if ahead.Pick != nil || ahead.Suggestion.ID != id || ahead.Plan.LockedBy == nil || *ahead.Plan.LockedBy != em || !ahead.Plan.LockedAt.Equal(noon) {
				t.Fatalf("ahead = %+v, plan %+v", ahead, ahead.Plan)
			}
			if n := client.Pick.Query().CountX(ctx); n != 0 || statusOf(client, id) != place.StatusWantToTry {
				t.Fatalf("%d meals and status %s before the day", n, statusOf(client, id))
			}

			// Act
			var s State
			for _, now := range days {
				s = opened(t, client, now)
				if now.Equal(saturday) && (s.Pick == nil || s.Pick.By != em || s.Pick.AgreedAt == nil || s.Suggestion != nil) {
					t.Errorf("on the day = %+v, pick %+v", s, s.Pick)
				}
			}

			// Assert
			meal := client.Pick.Query().OnlyX(ctx)
			if !meal.PickedAt.Equal(startOfDay(saturday)) || !meal.AgreedAt.Equal(noon) || meal.PickedBy != em.ID || *meal.Meal != pick.MealDinner {
				t.Errorf("meal = %+v", meal)
			}
			if meal.Outcome != pick.OutcomeMarked || statusOf(client, id) != place.StatusBeenThere {
				t.Errorf("outcome %s, status %s; want marked and been_there", meal.Outcome, statusOf(client, id))
			}
			if s.LastMeal == nil || s.LastMeal.Day != "2026-12-26" || s.Plan.LockedBy != nil || dayIn(s) != "2027-01-02" {
				t.Errorf("day after = %+v, plan for %s", s.LastMeal, dayIn(s))
			}
		})
	}
}

func TestAnotherPlaceLockedInOnTheDayWins(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	planned := addPlace(client, "a", place.StatusWantToTry)
	lockedFor(t, client, em, "2026-12-26")
	saturday := noon.AddDate(0, 0, 4)
	opened(t, client, saturday)
	other := addPlace(client, "b", place.StatusWantToTry)

	// Act
	_, err := picker.Lock(ctx, client, anh, other.String(), saturday)
	s := opened(t, client, saturday.AddDate(0, 0, 1))

	// Assert
	if err != nil {
		t.Fatal(err)
	}
	if s.LastMeal.PlaceID != other || statusOf(client, planned) != place.StatusWantToTry || statusOf(client, other) != place.StatusBeenThere {
		t.Errorf("last meal %+v, planned %s, other %s", s.LastMeal, statusOf(client, planned), statusOf(client, other))
	}
}

func TestABlacklistedPlaceIsNoLongerLockedIn(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	lost := addPlace(client, "a", place.StatusWantToTry)
	lockedFor(t, client, em, "2026-12-26")
	other := addPlace(client, "b", place.StatusWantToTry)

	for name, now := range map[string]time.Time{"before the day": noon.AddDate(0, 0, 1), "on the day": noon.AddDate(0, 0, 4)} {
		client.Place.UpdateOneID(lost).SetStatus(place.StatusBlacklisted).ExecX(ctx)

		// Act
		s := opened(t, client, now)

		// Assert
		if s.Pick != nil || s.Plan.LockedBy != nil || s.Suggestion == nil || s.Suggestion.ID != other {
			t.Errorf("%s: %+v, want another place, open", name, s)
		}
		client.Place.UpdateOneID(lost).SetStatus(place.StatusWantToTry).ExecX(ctx)
		client.DatePlan.Update().SetPlaceID(lost).SetLockedBy(2).SetLockedAt(noon).ExecX(ctx)
	}
}

func TestEatingAtThePlaceEarlierEndsThePlan(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := addPlace(client, "a", place.StatusWantToTry)
	lockedFor(t, client, em, "2026-12-26")
	if _, err := picker.Lock(ctx, client, anh, id.String(), noon); err != nil {
		t.Fatal(err)
	}

	// Act
	sameDay := opened(t, client, noon)
	nextDay := opened(t, client, noon.AddDate(0, 0, 1))

	// Assert
	if sameDay.Pick == nil || sameDay.Plan.LockedBy == nil {
		t.Errorf("same day = %+v, plan %+v; want the meal and the date", sameDay.Pick, sameDay.Plan)
	}
	if nextDay.Plan.LockedBy != nil || dayIn(nextDay) != "2026-12-29" {
		t.Errorf("next day = %+v for %s, want a new, open date", nextDay.Plan, dayIn(nextDay))
	}
}

func TestEitherPartnerReopensALockIn(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	addPlace(client, "a", place.StatusWantToTry)
	addPlace(client, "b", place.StatusWantToTry)
	locked := lockedFor(t, client, anh, "2026-12-26")

	// Act
	reopened := must(t)(Reopen(ctx, client, noon))
	again := must(t)(Lock(ctx, client, anh, locked.Suggestion.ID.String(), When{}, noon))
	changed := must(t)(Change(ctx, client, em, locked.Suggestion.ID.String(), noon))

	// Assert
	if reopened.Plan.LockedBy != nil || reopened.Suggestion.ID != locked.Suggestion.ID || dayIn(reopened) != "2026-12-26" {
		t.Errorf("reopened = %+v for %s, want the same place, open", reopened.Suggestion, dayIn(reopened))
	}
	if again.Plan.LockedBy == nil || dayIn(again) != "2026-12-26" {
		t.Errorf("locked in again = %+v, want the day kept", again.Plan)
	}
	if changed.Plan.LockedBy != nil || changed.Suggestion.ID == locked.Suggestion.ID || changed.TurnedDown.By != em || dayIn(changed) != "2026-12-26" {
		t.Errorf("changed = %+v, turned down %+v", changed, changed.TurnedDown)
	}
}

func TestATapOnAPlaceNoLongerShownDoesNothing(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	addPlace(client, "a", place.StatusWantToTry)
	addPlace(client, "b", place.StatusWantToTry)
	old := opened(t, client, noon).Suggestion.ID.String()
	current := must(t)(Change(ctx, client, em, old, noon)).Suggestion.ID

	// Act
	s := must(t)(Lock(ctx, client, anh, old, When{Day: "2026-12-26"}, noon))

	// Assert
	if s.Plan.LockedBy != nil || s.Suggestion.ID != current {
		t.Errorf("state = %+v, want the current place, open", s)
	}
}

func TestMovingTheDate(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := addPlace(client, "a", place.StatusWantToTry)
	lockedFor(t, client, em, "2026-12-26")

	// Act
	later := must(t)(Move(ctx, client, When{Day: "2026-12-27", Meal: "lunch"}, noon))
	today := must(t)(Move(ctx, client, When{Day: "2026-12-22", Meal: "lunch"}, noon))
	tooLate := must(t)(Move(ctx, client, When{Day: "2026-12-25", Meal: "dinner"}, noon))

	// Assert
	if dayIn(later) != "2026-12-27" || later.Plan.Meal != "lunch" || later.Plan.LockedBy == nil || later.Pick != nil {
		t.Errorf("later = %+v for %s, want still locked in", later.Plan, dayIn(later))
	}
	if today.Pick == nil || today.Pick.Place.ID != id || today.Pick.By != em || *today.Pick.Meal != pick.MealLunch || today.Plan.LockedBy != nil {
		t.Errorf("today = %+v, want the meal locked in by em", today.Pick)
	}
	if dayIn(tooLate) != "2026-12-22" || tooLate.Pick == nil {
		t.Errorf("plan for %s after it became today's meal, want it unchanged", dayIn(tooLate))
	}
}

func TestChoosingAPlaceForTheDateReplacesTheOneLockedIn(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	addPlace(client, "a", place.StatusWantToTry)
	lockedFor(t, client, em, "2026-12-26")
	wanted := addPlace(client, "b", place.StatusWantToTry)
	passed := addPlace(client, "c", place.StatusWantToTry)
	bad := addPlace(client, "d", place.StatusBlacklisted)

	// Act
	s := must(t)(Choose(ctx, client, anh, wanted.String(), []uuid.UUID{passed, wanted}, noon))
	_, refused := Choose(ctx, client, anh, bad.String(), nil, noon)

	// Assert
	if s.Pick != nil || s.Suggestion.ID != wanted || *s.Plan.LockedBy != anh || dayIn(s) != "2026-12-26" {
		t.Errorf("state = %+v, plan %+v", s, s.Plan)
	}
	if days, err := places.DaysTurnedDown(ctx, client, []uuid.UUID{passed, wanted}, noon); err != nil || days[passed] != 1 || days[wanted] != 0 {
		t.Errorf("days turned down = %v, %v", days, err)
	}
	var conflict httpx.ConflictError
	if !errors.As(refused, &conflict) {
		t.Errorf("blacklisted place: %v, want a conflict", refused)
	}
}

func TestWithoutPlacesThereIsNothingToShow(t *testing.T) {
	// Arrange
	client := setup(t)

	// Act
	s := opened(t, client, noon)

	// Assert
	if s.Suggestion != nil || s.Exhausted || s.Pick != nil || s.LastMeal != nil {
		t.Errorf("state = %+v", s)
	}
}
