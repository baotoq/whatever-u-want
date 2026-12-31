package places

import (
	"context"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/tag"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
)

var t0 = time.Date(2026, 12, 20, 10, 0, 0, 0, time.UTC)

func setup(t *testing.T) *ent.Client {
	t.Helper()
	client := dbtest.New(t)
	ctx := context.Background()
	for id, name := range map[int]string{1: "Anh", 2: "Em"} {
		err := client.Partner.Create().SetID(id).SetDisplayName(name).SetPasscodeHash("unused").Exec(ctx)
		if err != nil {
			t.Fatalf("create partner %d: %v", id, err)
		}
	}
	return client
}

func ptr(s string) *string { return &s }

func TestCreateStoresPlaceWithDefaultsAndFoldedKeys(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	in := CreateInput{
		Name:      "  Phở   Thìn ",
		Dishes:    ptr("Phở tái lăn"),
		Area:      ptr("Đống Đa"),
		PriceBand: ptr("under_100k"),
		MapsURL:   ptr("https://maps.app.goo.gl/abc"),
	}

	// Act
	got, err := Create(ctx, client, 1, in, t0)

	// Assert
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	if got.Name != "Phở Thìn" || got.Status != "want_to_try" {
		t.Errorf("name/status = %q/%q", got.Name, got.Status)
	}
	if got.CreatedBy.ID != 1 || got.UpdatedBy.ID != 1 || !got.CreatedAt.Equal(t0) || !got.UpdatedAt.Equal(t0) {
		t.Errorf("audit = %+v %v %+v %v", got.CreatedBy, got.CreatedAt, got.UpdatedBy, got.UpdatedAt)
	}
	stored := client.Place.GetX(ctx, got.ID)
	if stored.NameKey != "pho thin" || stored.DishesKey != "pho tai lan" || stored.AreaKey != "dong da" {
		t.Errorf("keys = %q %q %q", stored.NameKey, stored.DishesKey, stored.AreaKey)
	}
}

func TestCreateReusesTagsCaseInsensitivelyAndCreatesMissing(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	seeded := client.Tag.Query().CountX(ctx)

	// Act
	first, err1 := Create(ctx, client, 1, CreateInput{Name: "Quán A", Tags: []string{"CAY", "Ếch"}}, t0)
	second, err2 := Create(ctx, client, 2, CreateInput{Name: "Quán B", Tags: []string{"ếch", "ech ", "Cay"}}, t0)

	// Assert
	if err1 != nil || err2 != nil {
		t.Fatalf("create: %v, %v", err1, err2)
	}
	if n := client.Tag.Query().CountX(ctx); n != seeded+1 {
		t.Errorf("tag count = %d, want %d", n, seeded+1)
	}
	if first.Tags[0].ID != second.Tags[0].ID || first.Tags[1].ID != second.Tags[1].ID || len(second.Tags) != 2 {
		t.Errorf("tags not reused: %+v vs %+v", first.Tags, second.Tags)
	}
	cay := client.Tag.Query().Where(tag.NameKey("cay")).OnlyX(ctx)
	if cay.Name != "cay" {
		t.Errorf("seeded tag renamed to %q", cay.Name)
	}
}

func TestCheckNameMatchesActiveAndRecentlyRemovedButNotHidden(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	active, _ := Create(ctx, client, 1, CreateInput{Name: "Bún Chả"}, t0)
	recent, _ := Create(ctx, client, 1, CreateInput{Name: "bun cha"}, t0)
	hidden, _ := Create(ctx, client, 1, CreateInput{Name: "BÚN CHẢ"}, t0)
	now := t0.Add(40 * 24 * time.Hour)
	client.Place.UpdateOneID(recent.ID).SetRemovedAt(now.Add(-time.Hour)).SetRemovedBy(1).ExecX(ctx)
	client.Place.UpdateOneID(hidden.ID).SetRemovedAt(now.Add(-31 * 24 * time.Hour)).SetRemovedBy(1).ExecX(ctx)

	// Act
	got, err := CheckName(ctx, client, place.KindFood, "  bún   chả ", now)

	// Assert
	if err != nil {
		t.Fatalf("check name: %v", err)
	}
	ids := map[string]bool{}
	for _, d := range got {
		ids[d.ID.String()] = true
	}
	if len(got) != 2 || !ids[active.ID.String()] || !ids[recent.ID.String()] {
		t.Errorf("duplicates = %+v", got)
	}
}
