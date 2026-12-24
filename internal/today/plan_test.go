package today

import (
	"context"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/dateplan"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/places"
)

func at(day, hour int) time.Time {
	return time.Date(2026, 12, day, hour, 0, 0, 0, places.Vietnam)
}

func eat(client *ent.Client, name string, when time.Time) {
	id := addPlace(client, name, place.StatusBeenThere)
	client.Pick.Create().SetPlaceID(id).SetPickedBy(1).SetPickedAt(when).SetOutcome(pick.OutcomeKept).ExecX(context.Background())
}

func opened(t *testing.T, client *ent.Client, now time.Time) State {
	t.Helper()
	if err := Settle(context.Background(), client, now); err != nil {
		t.Fatalf("Settle: %v", err)
	}
	return must(t)(Read(context.Background(), client, now))
}

func dayIn(s State) string {
	if s.Plan.Day == nil {
		return ""
	}
	return *s.Plan.Day
}

func TestHabit(t *testing.T) {
	lunch := pick.MealLunch
	tests := []struct {
		name        string
		newestFirst []*ent.Pick
		want        habit
	}{
		{"no meals", nil, habit{meal: dateplan.MealDinner}},
		{"one meal is enough", []*ent.Pick{{PickedAt: at(19, 18)}}, habit{true, time.Saturday, dateplan.MealDinner}},
		{"most frequent", []*ent.Pick{{PickedAt: at(16, 12)}, {PickedAt: at(12, 18)}, {PickedAt: at(5, 19)}}, habit{true, time.Saturday, dateplan.MealDinner}},
		{"the latest of equal ones", []*ent.Pick{{PickedAt: at(20, 11)}, {PickedAt: at(12, 18)}}, habit{true, time.Sunday, dateplan.MealLunch}},
		{"locked in ahead for lunch", []*ent.Pick{{PickedAt: at(19, 0), Meal: &lunch}}, habit{true, time.Saturday, dateplan.MealLunch}},
		{"locked in after midnight in UTC", []*ent.Pick{{PickedAt: at(20, 1).UTC()}}, habit{true, time.Sunday, dateplan.MealDinner}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Act
			got := habitOf(tt.newestFirst)

			// Assert
			if got != tt.want {
				t.Errorf("habit = %+v, want %+v", got, tt.want)
			}
		})
	}
}

func TestThePlanIsForTheUsualDay(t *testing.T) {
	// Arrange
	client := setup(t)
	eat(client, "a", at(5, 18))
	eat(client, "b", at(12, 18))
	eat(client, "c", at(17, 12))

	// Act
	s := opened(t, client, noon)

	// Assert
	if dayIn(s) != "2026-12-26" || s.Plan.Meal != dateplan.MealDinner || s.Suggestion == nil || s.Plan.LockedBy != nil {
		t.Errorf("plan = %s %+v, suggestion %v; want Saturday evening, open", dayIn(s), s.Plan, s.Suggestion)
	}
}

func TestWhenAPlanEnds(t *testing.T) {
	saturday := at(19, 18)
	tests := []struct {
		name    string
		meals   []time.Time
		then    []time.Time
		now     time.Time
		started string
		day     string
	}{
		{"before its day", []time.Time{saturday}, nil, at(25, 9), "2026-12-22", "2026-12-26"},
		{"on its day", []time.Time{saturday}, nil, at(26, 9), "2026-12-22", "2026-12-26"},
		{"missed, but the week is not over", []time.Time{saturday}, nil, at(27, 9), "2026-12-22", "2026-12-27"},
		{"missed and the week is over", []time.Time{saturday}, nil, at(28, 9), "2026-12-28", "2027-01-02"},
		{"eaten on its day", []time.Time{saturday}, []time.Time{at(26, 18)}, at(27, 9), "2026-12-27", "2027-01-02"},
		{"an extra meal before its day", []time.Time{saturday}, []time.Time{at(23, 12)}, at(24, 9), "2026-12-22", "2026-12-26"},
		{"no day known", nil, nil, at(27, 9), "2026-12-22", ""},
		{"no day known and the week is over", nil, nil, at(28, 9), "2026-12-28", ""},
		{"the first meal", nil, []time.Time{at(24, 18)}, at(25, 9), "2026-12-25", "2026-12-31"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Arrange
			client := setup(t)
			addPlace(client, "x", place.StatusWantToTry)
			for _, m := range tt.meals {
				eat(client, "before", m)
			}
			opened(t, client, noon)
			for _, m := range tt.then {
				eat(client, "then", m)
			}

			// Act
			s := opened(t, client, tt.now)

			// Assert
			if row := client.DatePlan.Query().OnlyX(context.Background()); row.StartedOn != tt.started || dayIn(s) != tt.day {
				t.Errorf("started on %s for %q, want %s for %q", row.StartedOn, dayIn(s), tt.started, tt.day)
			}
		})
	}
}
