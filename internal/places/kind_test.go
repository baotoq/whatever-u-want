package places

import (
	"context"
	"errors"
	"net/url"
	"slices"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

func TestShopsHaveTheirOwnList(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	const link = "https://www.google.com/maps/place/X/data=!4m2!3m1!1s0xa5:0x5"
	if _, err := Create(ctx, client, 1, CreateInput{Name: "Bún chả", Tags: []string{"quà"}}, t0); err != nil {
		t.Fatal(err)
	}
	shop, err := Create(ctx, client, 1, CreateInput{Kind: "shopping", Name: "Bến Thành", Tags: []string{"Quà"}, MapsURL: ptr(link)}, t0)
	if err != nil {
		t.Fatal(err)
	}

	for query, want := range map[string][]string{
		"":                      {"Bún chả"},
		"kind=food&tag=qua":     {"Bún chả"},
		"kind=shopping":         {"Bến Thành"},
		"kind=shopping&tag=qua": {"Bến Thành"},
	} {
		t.Run(query, func(t *testing.T) {
			// Act
			q, _ := url.ParseQuery(query)
			f, err := ParseFilter(q)
			if err != nil {
				t.Fatal(err)
			}
			got, err := List(ctx, client, f)

			// Assert
			if err != nil || !slices.Equal(names(got), want) {
				t.Errorf("got %v, %v; want %v", names(got), err, want)
			}
		})
	}

	t.Run("never up for a meal", func(t *testing.T) {
		pool, _, err := EligiblePlaces(ctx, client, Filter{Kind: place.KindShopping}, nil)
		if err != nil || len(pool) != 1 || pool[0].ID == shop.ID {
			t.Errorf("pool %v, %v; want only the place to eat at", pool, err)
		}
	})

	t.Run("a name is looked for among its own kind", func(t *testing.T) {
		for kind, want := range map[place.Kind]int{place.KindFood: 0, place.KindShopping: 1} {
			got, err := CheckName(ctx, client, kind, "ben thanh", t0)
			if err != nil || len(got) != want {
				t.Errorf("%s: got %v, %v; want %d", kind, got, err, want)
			}
		}
	})

	t.Run("a link match says what kind it is", func(t *testing.T) {
		got, err := MapsMatches(ctx, client, "0xa5:0x5", nil, t0)
		if err != nil || len(got) != 1 || got[0].Kind != "shopping" {
			t.Errorf("got %v, %v; want one shop", got, err)
		}
	})
}

func TestAnEditedShopStaysAShop(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	shop, err := Create(ctx, client, 1, CreateInput{Kind: "shopping", Name: "Bến Thành"}, t0)
	if err != nil {
		t.Fatal(err)
	}

	// Act
	updated, err := Update(ctx, client, 1, shop.ID.String(), UpdateInput{Tags: Optional[[]string]{Set: true, Value: &[]string{"cơm", "quà"}}}, t0)

	// Assert
	if err != nil || updated.Kind != "shopping" || len(updated.Tags) != 2 {
		t.Fatalf("got %+v, %v", updated, err)
	}
	for _, tg := range updated.Tags {
		if kind := client.Tag.GetX(ctx, tg.ID).Kind; kind != "shopping" {
			t.Errorf("tag %q is of kind %s", tg.Name, kind)
		}
	}
}

func TestAShopIsNotMissed(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	ids := map[string]uuid.UUID{}
	for kind, name := range map[string]string{"food": "Bún chả", "shopping": "Bến Thành"} {
		p, err := Create(ctx, client, 1, CreateInput{Kind: kind, Name: name}, t0)
		if err != nil {
			t.Fatal(err)
		}
		client.Place.UpdateOneID(p.ID).SetStatus(place.StatusBeenThere).ExecX(ctx)
		ids[kind] = p.ID
	}
	later := t0.Add(100 * 24 * time.Hour)

	// Act
	missed, err := Missed(ctx, client, later)
	if err != nil {
		t.Fatal(err)
	}
	shop, err := Get(ctx, client, ids["shopping"].String(), later)

	// Assert
	if err != nil || !slices.Equal(names(missed), []string{"Bún chả"}) || shop.LongUnpicked != nil {
		t.Errorf("missed %v, shop gap %v, %v; want only the place to eat at", names(missed), shop.LongUnpicked, err)
	}
}

func TestUnknownKindOfPlaceIsRefused(t *testing.T) {
	client := setup(t)
	var fields httpx.FieldErrors
	if _, err := Create(context.Background(), client, 1, CreateInput{Kind: "xe", Name: "X"}, t0); !errors.As(err, &fields) || fields["kind"] != "invalid" {
		t.Errorf("create: got %v, want kind invalid", err)
	}
	if _, err := ParseFilter(url.Values{"kind": {"xe"}}); !errors.As(err, &fields) || fields["kind"] != "invalid" {
		t.Errorf("filter: got %v, want kind invalid", err)
	}
}
