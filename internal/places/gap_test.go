package places

import (
	"context"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/google/uuid"
)

func TestLongUnpickedCountsCalendarDaysInVietnam(t *testing.T) {
	// Arrange
	now := time.Date(2026, 12, 20, 3, 0, 0, 0, time.UTC)
	at := func(daysAgo int) *time.Time {
		t := now.AddDate(0, 0, -daysAgo)
		return &t
	}
	justAfterMidnight := time.Date(2026, 10, 20, 17, 30, 0, 0, time.UTC)
	cases := []struct {
		name      string
		status    place.Status
		lastPick  *time.Time
		createdAt time.Time
		want      *Gap
	}{
		{"picked exactly 60 days ago", place.StatusBeenThere, at(60), *at(100), nil},
		{"picked 61 days ago", place.StatusBeenThere, at(61), *at(100), &Gap{Days: 61}},
		{"picked at 00:30 in Vietnam counts the Vietnam date, not the UTC one", place.StatusBeenThere, &justAfterMidnight, *at(100), nil},
		{"never picked, added 61 days ago", place.StatusBeenThere, nil, *at(61), &Gap{Days: 61, NeverPicked: true}},
		{"never picked, added 10 days ago", place.StatusBeenThere, nil, *at(10), nil},
		{"want to try picked long ago", place.StatusWantToTry, at(90), *at(100), nil},
		{"blacklisted picked long ago", place.StatusBlacklisted, at(90), *at(100), nil},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			// Act
			got := LongUnpicked(c.status, c.lastPick, c.createdAt, now)

			// Assert
			if (got == nil) != (c.want == nil) || (got != nil && *got != *c.want) {
				t.Errorf("LongUnpicked = %+v, want %+v", got, c.want)
			}
		})
	}
}

func TestALockInCountsUnlessAnotherReplacedItThatDay(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	evening := time.Date(2026, 12, 20, 23, 0, 0, 0, Vietnam)
	lockIn := func(name string, at time.Time, outcome pick.Outcome) uuid.UUID {
		p, err := Create(ctx, client, 1, CreateInput{Name: name}, evening)
		if err != nil {
			t.Fatalf("Create: %v", err)
		}
		client.Pick.Create().SetPlaceID(p.ID).SetPickedBy(1).SetPickedAt(at).SetOutcome(outcome).ExecX(ctx)
		return p.ID
	}
	replaced := lockIn("đóng cửa", evening.Add(-time.Hour), pick.OutcomeSkipped)
	eaten := lockIn("dự phòng", evening, pick.OutcomeKept)
	dayBefore := lockIn("trước feature 011", evening.AddDate(0, 0, -1), pick.OutcomeSkipped)

	// Act
	last, err := LastMeals(ctx, client, []uuid.UUID{replaced, eaten, dayBefore})

	// Assert
	if err != nil {
		t.Fatalf("LastMeals: %v", err)
	}
	if _, counts := last[replaced]; counts || !last[eaten].Equal(evening) || !last[dayBefore].Equal(evening.AddDate(0, 0, -1)) {
		t.Errorf("last meals = %v, want none for the replaced one", last)
	}
}
