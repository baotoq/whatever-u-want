package mapslink

import (
	"context"
	"testing"

	"github.com/baotoq/whatever-u-want/internal/places"
)

func TestFindPositionFollowsAnOldShortLink(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	p, err := places.Create(ctx, client, 1, places.CreateInput{Name: "Ăn ngon", MapsURL: ptr("https://maps.app.goo.gl/AbC")}, t0)
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	resolver := &fakeResolver{final: fullQuan1}

	// Act
	first, err1 := FindPosition(ctx, client, resolver, 1, p.ID.String(), t0)
	second, err2 := FindPosition(ctx, client, resolver, 1, p.ID.String(), t0)

	// Assert
	if err1 != nil || err2 != nil {
		t.Fatalf("FindPosition: %v, %v", err1, err2)
	}
	if got := first.Place.Position; !first.Found || got == nil || got.Lat != 10.777928 || !got.Exact {
		t.Errorf("first = %+v", got)
	}
	if !second.Found || resolver.calls != 1 {
		t.Errorf("second found %v after %d requests, want the stored position without another", second.Found, resolver.calls)
	}
}
