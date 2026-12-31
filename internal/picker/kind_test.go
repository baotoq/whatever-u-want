package picker

import (
	"context"
	"errors"
	"math/rand/v2"
	"testing"

	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

func TestAShopIsNeverPickedForAMeal(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	shop, err := places.Create(ctx, client, 1, places.CreateInput{Kind: "shopping", Name: "Cà phê vải"}, t0)
	if err != nil {
		t.Fatal(err)
	}

	for _, in := range []SuggestInput{{}, {Craving: "coffee"}} {
		// Act
		res, err := Suggest(ctx, client, in, rand.New(rand.NewPCG(1, 2)), t0)

		// Assert
		if err != nil || res.Place != nil || res.PoolSize != 0 {
			t.Errorf("craving %q: got %+v, %v; want nothing to pick", in.Craving, res, err)
		}
	}
	if _, err := Lock(ctx, client, auth.Partner{ID: 1}, shop.ID.String(), t0); !errors.Is(err, httpx.ErrNotFound) {
		t.Errorf("lock: got %v, want not found", err)
	}
}
