package places

import (
	"context"
	"errors"
	"slices"
	"testing"

	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

func values(p *Place) []string {
	var out []string
	for _, r := range p.Ratings {
		out = append(out, r.By.DisplayName+" "+r.Value)
	}
	return out
}

func TestEachPartnerHasOneRatingOfTheirOwn(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	p := createPlace(t, client, CreateInput{Name: "Phở"})
	id := p.ID.String()

	// Act
	_, err1 := Rate(ctx, client, 1, id, RateInput{Value: "good"}, t0)
	_, err2 := Rate(ctx, client, 2, id, RateInput{Value: "bad"}, t0)
	changed, err3 := Rate(ctx, client, 1, id, RateInput{Value: "ok"}, t0)
	removed, err4 := Unrate(ctx, client, 2, id, t0)

	// Assert
	if err := errors.Join(err1, err2, err3, err4); err != nil {
		t.Fatal(err)
	}
	first, second := p.CreatedBy.DisplayName, changed.Ratings[1].By.DisplayName
	if want := []string{first + " ok", second + " bad"}; !slices.Equal(values(changed), want) {
		t.Errorf("ratings = %q, want %q", values(changed), want)
	}
	if want := []string{first + " ok"}; !slices.Equal(values(removed), want) {
		t.Errorf("after removing = %q, want %q", values(removed), want)
	}
}

func TestRateRefusesUnknownValuesOtherMealsAndBlacklistedPlaces(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	p := createPlace(t, client, CreateInput{Name: "Phở"})
	disliked := createPlace(t, client, CreateInput{Name: "Chê"})
	if _, err := Blacklist(ctx, client, 1, disliked.ID.String(), BlacklistInput{}, t0); err != nil {
		t.Fatalf("Blacklist: %v", err)
	}
	other := createPlace(t, client, CreateInput{Name: "Bún"})
	meal := client.Pick.Create().SetPlaceID(other.ID).SetPickedBy(1).SetPickedAt(t0).SaveX(ctx).ID

	// Act
	_, unknown := Rate(ctx, client, 1, p.ID.String(), RateInput{Value: "great"}, t0)
	_, foreign := Rate(ctx, client, 1, p.ID.String(), RateInput{Value: "good", PickID: &meal}, t0)
	_, blacklisted := Rate(ctx, client, 1, disliked.ID.String(), RateInput{Value: "good"}, t0)
	_, missing := Rate(ctx, client, 1, uuid.NewString(), RateInput{Value: "good"}, t0)

	// Assert
	var fields httpx.FieldErrors
	var conflict httpx.ConflictError
	if !errors.As(unknown, &fields) || !errors.As(foreign, &fields) || !errors.As(blacklisted, &conflict) || !errors.Is(missing, httpx.ErrNotFound) {
		t.Errorf("unknown %v, foreign %v, blacklisted %v, missing %v", unknown, foreign, blacklisted, missing)
	}
}
