package places_test

import (
	"context"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/picker"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
	"github.com/google/uuid"
)

func TestTurnDownsCountDaysSinceTheLastPick(t *testing.T) {
	// Arrange
	client := dbtest.New(t)
	ctx := context.Background()
	anh, em := auth.Partner{ID: 1, DisplayName: "Anh"}, auth.Partner{ID: 2, DisplayName: "Em"}
	for _, p := range []auth.Partner{anh, em} {
		client.Partner.Create().SetID(p.ID).SetDisplayName(p.DisplayName).SetPasscodeHash("unused").ExecX(ctx)
	}
	now := time.Date(2026, 12, 23, 12, 0, 0, 0, places.Vietnam)
	add := func(name string) uuid.UUID {
		p, err := places.Create(ctx, client, 1, places.CreateInput{Name: name}, now)
		if err != nil {
			t.Fatal(err)
		}
		return p.ID
	}
	refused, chosen := add("a"), add("b")
	turnDown := func(partner auth.Partner, daysAgo int) {
		if err := places.RecordTurnDowns(ctx, client, partner.ID, []uuid.UUID{refused, chosen, uuid.New()}, now.AddDate(0, 0, -daysAgo)); err != nil {
			t.Fatal(err)
		}
	}
	turnDown(anh, 181)
	turnDown(anh, 170)
	turnDown(anh, 5)
	turnDown(anh, 4)
	turnDown(em, 4)
	turnDown(em, 3)
	if _, err := picker.Lock(ctx, client, anh, chosen.String(), now.AddDate(0, 0, -2), refused, chosen); err != nil {
		t.Fatal(err)
	}

	// Act
	days, err := places.DaysTurnedDown(ctx, client, []uuid.UUID{refused, chosen}, now)

	// Assert
	if err != nil {
		t.Fatal(err)
	}
	if days[refused] != 5 || days[chosen] != 0 {
		t.Errorf("refused %d days, chosen %d; want 5 and 0", days[refused], days[chosen])
	}

	// Act
	p, err := places.ForgetTurnDowns(ctx, client, refused.String(), now)

	// Assert
	if err != nil || p.TurnedDownOften != nil {
		t.Errorf("after ending it: %+v, %v", p, err)
	}
}
