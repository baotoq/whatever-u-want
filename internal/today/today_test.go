package today

import (
	"context"
	"sync"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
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

func TestTheSuggestionStaysForTheDay(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	for _, name := range []string{"a", "b", "c", "d", "e"} {
		addPlace(client, name, place.StatusWantToTry)
	}
	first := must(t)(Read(ctx, client, noon))

	// Act and Assert
	for range 10 {
		if again := must(t)(Read(ctx, client, noon.Add(11*time.Hour))); again.Suggestion.ID != first.Suggestion.ID {
			t.Fatalf("suggestion changed from %s to %s", first.Suggestion.Name, again.Suggestion.Name)
		}
	}
}

func TestABlacklistedSuggestionIsReplaced(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	addPlace(client, "a", place.StatusWantToTry)
	addPlace(client, "b", place.StatusWantToTry)
	first := must(t)(Read(ctx, client, noon)).Suggestion
	client.Place.UpdateOneID(first.ID).SetStatus(place.StatusBlacklisted).ExecX(ctx)

	// Act
	next := must(t)(Read(ctx, client, noon))

	// Assert
	if next.Suggestion == nil || next.Suggestion.ID == first.ID || next.TurnedDown != nil {
		t.Errorf("next = %+v turned down %+v", next.Suggestion, next.TurnedDown)
	}
}

func TestTwoTapsOnTheSamePlaceCountOnce(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	for _, name := range []string{"a", "b", "c"} {
		addPlace(client, name, place.StatusWantToTry)
	}
	shown := must(t)(Read(ctx, client, noon)).Suggestion.ID.String()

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
	if row := client.DailySuggestion.Query().OnlyX(ctx); len(row.TurnedDown) != 1 || row.PlaceID.String() == shown {
		t.Errorf("row = %+v, want one place turned down", row)
	}
}

func TestTurningEverythingDownOffersToStartOver(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	addPlace(client, "a", place.StatusWantToTry)
	addPlace(client, "b", place.StatusBeenThere)
	addPlace(client, "chê", place.StatusBlacklisted)
	first := must(t)(Read(ctx, client, noon)).Suggestion

	// Act
	second := must(t)(Change(ctx, client, em, first.ID.String(), noon))
	last := must(t)(Change(ctx, client, anh, second.Suggestion.ID.String(), noon))
	fresh := must(t)(Restart(ctx, client, noon))
	tomorrow := must(t)(Read(ctx, client, noon.AddDate(0, 0, 1)))

	// Assert
	if second.TurnedDown.Name != first.Name || second.TurnedDown.By != em {
		t.Errorf("turned down = %+v", second.TurnedDown)
	}
	if last.Suggestion != nil || !last.Exhausted {
		t.Errorf("last = %+v, want nothing left", last)
	}
	if fresh.Suggestion == nil || fresh.Exhausted || fresh.TurnedDown != nil || tomorrow.TurnedDown != nil {
		t.Errorf("fresh = %+v, tomorrow = %+v", fresh, tomorrow)
	}
}

func TestLockingTwiceCreatesOneLockIn(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	a := addPlace(client, "a", place.StatusWantToTry)
	b := addPlace(client, "b", place.StatusWantToTry)

	// Act
	var wg sync.WaitGroup
	states := make(chan State, 2)
	for partner, id := range map[auth.Partner]uuid.UUID{anh: a, em: b} {
		wg.Go(func() {
			s, err := Lock(ctx, client, partner, id.String(), noon)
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
			t.Errorf("state = %+v, want the one lock-in", s)
		}
	}
}

func TestWithoutPlacesThereIsNothingToShow(t *testing.T) {
	// Arrange
	client := setup(t)

	// Act
	s := must(t)(Read(context.Background(), client, noon))

	// Assert
	if s.Suggestion != nil || s.Exhausted || s.Pick != nil || s.Yesterday != nil {
		t.Errorf("state = %+v", s)
	}
}

func TestStartingOverForgetsTheDaysTurnDowns(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := addPlace(client, "a", place.StatusWantToTry)
	must(t)(Change(ctx, client, em, must(t)(Read(ctx, client, noon)).Suggestion.ID.String(), noon))
	before, err1 := places.DaysTurnedDown(ctx, client, []uuid.UUID{id}, noon)

	// Act
	must(t)(Restart(ctx, client, noon))

	// Assert
	after, err2 := places.DaysTurnedDown(ctx, client, []uuid.UUID{id}, noon)
	if err1 != nil || err2 != nil || before[id] != 1 || after[id] != 0 {
		t.Errorf("before %d, after %d (%v, %v); want 1 and 0", before[id], after[id], err1, err2)
	}
}
