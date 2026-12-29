package today

import (
	"context"
	"errors"
	"maps"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

func addPick(client *ent.Client, placeID uuid.UUID, at time.Time) uuid.UUID {
	return client.Pick.Create().SetPlaceID(placeID).SetPickedBy(2).SetPickedAt(at).SaveX(context.Background()).ID
}

func statusOf(client *ent.Client, id uuid.UUID) place.Status {
	return client.Place.GetX(context.Background(), id).Status
}

func outcomeOf(client *ent.Client, id uuid.UUID) pick.Outcome {
	return client.Pick.GetX(context.Background(), id).Outcome
}

func TestSettleMarksOnlyTheFinalLockInOfPastDays(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	yesterday := noon.AddDate(0, 0, -1)
	lunch := addPlace(client, "lunch", place.StatusWantToTry)
	dinner := addPlace(client, "dinner", place.StatusWantToTry)
	removed := addPlace(client, "removed", place.StatusWantToTry)
	again := addPlace(client, "again", place.StatusBeenThere)
	disliked := addPlace(client, "disliked", place.StatusBlacklisted)
	current := addPlace(client, "current", place.StatusWantToTry)
	client.Place.UpdateOneID(removed).SetRemovedAt(noon).SetRemovedBy(1).ExecX(ctx)

	lunchPick := addPick(client, lunch, yesterday)
	dinnerPick := addPick(client, dinner, time.Date(2026, 12, 21, 23, 59, 0, 0, yesterday.Location()))
	addPick(client, removed, time.Date(2026, 12, 21, 23, 59, 30, 0, yesterday.Location()))
	againPick := addPick(client, again, noon.AddDate(0, 0, -3))
	dislikedPick := addPick(client, disliked, noon.AddDate(0, 0, -4))
	currentPick := addPick(client, current, time.Date(2026, 12, 22, 0, 1, 0, 0, yesterday.Location()))

	// Act
	err := Settle(ctx, client, noon)

	// Assert
	if err != nil {
		t.Fatalf("Settle: %v", err)
	}
	for name, got := range map[string]struct{ status, want place.Status }{
		"lunch":    {statusOf(client, lunch), place.StatusWantToTry},
		"dinner":   {statusOf(client, dinner), place.StatusBeenThere},
		"removed":  {statusOf(client, removed), place.StatusWantToTry},
		"disliked": {statusOf(client, disliked), place.StatusBlacklisted},
		"current":  {statusOf(client, current), place.StatusWantToTry},
	} {
		if got.status != got.want {
			t.Errorf("%s is %s, want %s", name, got.status, got.want)
		}
	}
	for name, got := range map[string]struct{ outcome, want pick.Outcome }{
		"lunch":    {outcomeOf(client, lunchPick), pick.OutcomeSkipped},
		"dinner":   {outcomeOf(client, dinnerPick), pick.OutcomeMarked},
		"again":    {outcomeOf(client, againPick), pick.OutcomeKept},
		"disliked": {outcomeOf(client, dislikedPick), pick.OutcomeKept},
		"current":  {outcomeOf(client, currentPick), pick.OutcomePending},
	} {
		if got.outcome != got.want {
			t.Errorf("lock-in %s is %s, want %s", name, got.outcome, got.want)
		}
	}
}

func TestSettleLeavesAPartnersLaterChangeAlone(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := addPlace(client, "a", place.StatusWantToTry)
	addPick(client, id, noon.AddDate(0, 0, -1))
	if err := Settle(ctx, client, noon); err != nil {
		t.Fatalf("Settle: %v", err)
	}
	client.Place.UpdateOneID(id).SetStatus(place.StatusWantToTry).ExecX(ctx)

	// Act
	err := Settle(ctx, client, noon.AddDate(0, 0, 1))

	// Assert
	if err != nil || statusOf(client, id) != place.StatusWantToTry {
		t.Errorf("status = %s, %v; want the partner's choice", statusOf(client, id), err)
	}
}

func TestNotGoneTakesTheLastMealBackAndCanBeUndone(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := addPlace(client, "Lẩu Cô Ba", place.StatusWantToTry)
	day, agreed := noon.AddDate(0, 0, -5), noon.AddDate(0, 0, -8)
	picked := client.Pick.Create().SetPlaceID(id).SetPickedBy(2).SetPickedAt(day).
		SetAgreedAt(agreed).SetMeal(pick.MealLunch).SaveX(ctx).ID
	if err := Settle(ctx, client, noon); err != nil {
		t.Fatalf("Settle: %v", err)
	}
	if last := must(t)(Read(ctx, client, noon)).LastMeal; last == nil || last.PickID != picked || last.PlaceName != "Lẩu Cô Ba" {
		t.Fatalf("last meal = %+v", last)
	}

	// Act
	undo, err := NotGone(ctx, client, picked.String(), noon)

	// Assert
	if err != nil {
		t.Fatalf("NotGone: %v", err)
	}
	if n := client.Pick.Query().CountX(ctx); n != 0 || statusOf(client, id) != place.StatusWantToTry {
		t.Errorf("%d lock-ins left, status %s", n, statusOf(client, id))
	}

	// Act
	err1 := UndoNotGone(ctx, client, undo, noon)
	err2 := UndoNotGone(ctx, client, undo, noon)

	// Assert
	if err := errors.Join(err1, err2); err != nil {
		t.Fatalf("UndoNotGone: %v", err)
	}
	back := client.Pick.Query().OnlyX(ctx)
	if back.PickedBy != 2 || !back.PickedAt.Equal(day) || !back.AgreedAt.Equal(agreed) || *back.Meal != pick.MealLunch {
		t.Errorf("lock-in %+v, want it as before", back)
	}
	if statusOf(client, id) != place.StatusBeenThere {
		t.Errorf("status %s, want been_there", statusOf(client, id))
	}
}

func TestNotGoneKeepsAPlaceVisitedOnAnotherDay(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := addPlace(client, "a", place.StatusWantToTry)
	addPick(client, id, noon.AddDate(0, 0, -2))
	yesterday := addPick(client, id, noon.AddDate(0, 0, -1))
	if err := Settle(ctx, client, noon); err != nil {
		t.Fatalf("Settle: %v", err)
	}

	// Act
	_, err := NotGone(ctx, client, yesterday.String(), noon)

	// Assert
	if err != nil || statusOf(client, id) != place.StatusBeenThere {
		t.Errorf("status = %s, %v; want been_there from the day before", statusOf(client, id), err)
	}
}

func TestNotGoneLeavesARegularVisited(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := addPlace(client, "a", place.StatusWantToTry)
	picked := addPick(client, id, noon.AddDate(0, 0, -1))
	if err := Settle(ctx, client, noon); err != nil {
		t.Fatalf("Settle: %v", err)
	}
	if got := outcomeOf(client, picked); got != pick.OutcomeMarked {
		t.Fatalf("lock-in is %s, want marked", got)
	}
	if _, err := places.SetRegular(ctx, client, 1, id.String(), true, noon); err != nil {
		t.Fatalf("SetRegular: %v", err)
	}

	// Act
	undo, err := NotGone(ctx, client, picked.String(), noon)

	// Assert
	if err != nil {
		t.Fatalf("NotGone: %v", err)
	}
	got := client.Place.GetX(ctx, id)
	if got.Status != place.StatusBeenThere || !got.Regular || undo.Marked {
		t.Errorf("status %s, regular %v, marked %v; want a visited regular left alone", got.Status, got.Regular, undo.Marked)
	}
}

func TestOnlyMealsOfTheLastWeekCanBeTakenBack(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := addPlace(client, "a", place.StatusWantToTry)
	old := addPick(client, id, noon.AddDate(0, 0, -8))
	if err := Settle(ctx, client, noon); err != nil {
		t.Fatalf("Settle: %v", err)
	}

	// Act
	_, notGone := NotGone(ctx, client, old.String(), noon)
	undo := UndoNotGone(ctx, client, Undo{PlaceID: id, At: noon, By: 1}, noon)

	// Assert
	var fields httpx.FieldErrors
	if !errors.Is(notGone, httpx.ErrNotFound) || !errors.As(undo, &fields) {
		t.Errorf("not gone: %v, undo: %v; want both refused", notGone, undo)
	}
}

func TestNotGoneTakesTheMealsRatingsBackAndUndoReturnsThem(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := addPlace(client, "a", place.StatusBeenThere)
	meal := addPick(client, id, noon.AddDate(0, 0, -1))
	if err := Settle(ctx, client, noon); err != nil {
		t.Fatalf("Settle: %v", err)
	}
	rate := func(partner int, value string, pickID *uuid.UUID) {
		t.Helper()
		if _, err := places.Rate(ctx, client, partner, id.String(), places.RateInput{Value: value, PickID: pickID}, noon); err != nil {
			t.Fatalf("Rate: %v", err)
		}
	}
	rate(1, "good", nil)
	rate(1, "ok", &meal)
	rate(1, "bad", &meal)
	rate(2, "good", &meal)
	ratings := func() map[int]string {
		out := map[int]string{}
		for _, r := range client.Rating.Query().AllX(ctx) {
			out[r.PartnerID] = string(r.Value)
		}
		return out
	}

	// Act
	undo, err := NotGone(ctx, client, meal.String(), noon)
	taken := ratings()
	undoErr := UndoNotGone(ctx, client, undo, noon)
	returned := ratings()

	// Assert
	if err := errors.Join(err, undoErr); err != nil {
		t.Fatal(err)
	}
	if !maps.Equal(taken, map[int]string{1: "good"}) {
		t.Errorf("after taking the meal back = %v, want only the older rating", taken)
	}
	if !maps.Equal(returned, map[int]string{1: "bad", 2: "good"}) {
		t.Errorf("after undo = %v", returned)
	}
}

func TestTheHomeScreenHasThePhotosOfItsMeals(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := addPlace(client, "a", place.StatusBeenThere)
	last, current := addPick(client, id, noon.AddDate(0, 0, -1)), addPick(client, id, noon)
	before := opened(t, client, noon)
	for _, meal := range []uuid.UUID{last, current} {
		client.MealPhoto.Create().SetPickID(meal).SetAddedBy(2).SetLarge([]byte{1}).SetSmall([]byte{1}).SetBytes(2).ExecX(ctx)
	}

	// Act
	after := opened(t, client, noon)

	// Assert
	if before.PickPhoto != nil || before.LastMeal.Photo != nil || before.LastMeal.HasPhoto {
		t.Errorf("without photos: today %+v, last meal %+v", before.PickPhoto, before.LastMeal)
	}
	if p := after.PickPhoto; p == nil || p.PickID != current || p.Day != "2026-12-22" || p.By.ID != 2 {
		t.Errorf("today's photo = %+v", p)
	}
	if p := after.LastMeal.Photo; p == nil || p.PickID != last || p.Day != "2026-12-21" || !after.LastMeal.HasPhoto {
		t.Errorf("last meal's photo = %+v", p)
	}
}

func TestTheLastMealStaysForAWeekOrUntilBothRated(t *testing.T) {
	tests := []struct {
		name    string
		daysAgo int
		rated   map[int]int
		want    bool
	}{
		{"yesterday, rated by both", 1, map[int]int{1: 0, 2: 0}, true},
		{"3 days ago, not rated", 3, nil, true},
		{"3 days ago, rated by one", 3, map[int]int{1: 0}, true},
		{"3 days ago, rated by both", 3, map[int]int{1: 0, 2: 2}, false},
		{"3 days ago, rated by both after an earlier meal", 3, map[int]int{1: 9, 2: 9}, true},
		{"7 days ago", 7, nil, true},
		{"8 days ago", 8, nil, false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Arrange
			client := setup(t)
			ctx := context.Background()
			id := addPlace(client, "a", place.StatusBeenThere)
			addPick(client, id, noon.AddDate(0, 0, -tt.daysAgo))
			for partner, daysAgo := range tt.rated {
				if _, err := places.Rate(ctx, client, partner, id.String(), places.RateInput{Value: "good"}, noon.AddDate(0, 0, -daysAgo)); err != nil {
					t.Fatalf("Rate: %v", err)
				}
			}

			// Act
			last := opened(t, client, noon).LastMeal

			// Assert
			if (last != nil) != tt.want {
				t.Errorf("last meal = %+v, want shown: %v", last, tt.want)
			}
		})
	}
}
