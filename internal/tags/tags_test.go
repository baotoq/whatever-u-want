package tags

import (
	"context"
	"errors"
	"slices"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/tag"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

func setup(t *testing.T) *ent.Client {
	t.Helper()
	client := dbtest.New(t)
	client.Partner.Create().SetID(1).SetDisplayName("Anh").SetPasscodeHash("unused").ExecX(context.Background())
	return client
}

func placeWithTags(t *testing.T, client *ent.Client, name string, tagNames ...string) uuid.UUID {
	t.Helper()
	ctx := context.Background()
	linked, err := EnsureByNames(ctx, client, tag.KindFood, tagNames)
	if err != nil {
		t.Fatalf("ensure tags: %v", err)
	}
	p := client.Place.Create().
		SetName(name).SetNameKey(name).
		SetCreatedBy(1).SetUpdatedBy(1).
		AddTags(linked...).
		SaveX(ctx)
	return p.ID
}

func byName(t *testing.T, client *ent.Client, name string) *ent.Tag {
	t.Helper()
	return client.Tag.Query().Where(tag.Name(name)).OnlyX(context.Background())
}

func TestPopularTagsAreReadyMade(t *testing.T) {
	// Arrange
	client := setup(t)

	// Act
	items, err := List(context.Background(), client, tag.KindFood)

	// Assert
	if err != nil {
		t.Fatalf("list: %v", err)
	}
	names := map[string]bool{}
	for _, it := range items {
		names[it.Name] = true
	}
	for _, want := range []string{"cơm", "món nước", "mì cay", "bánh mì", "gà rán", "pizza", "ốc", "healthy"} {
		if !names[want] {
			t.Errorf("tag %q is missing", want)
		}
	}
}

func TestListCountsActivePlaces(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	placeWithTags(t, client, "a", "cay", "lẩu")
	removed := placeWithTags(t, client, "b", "cay")
	client.Place.UpdateOneID(removed).SetRemovedAt(time.Now()).SetRemovedBy(1).ExecX(ctx)

	// Act
	items, err := List(ctx, client, tag.KindFood)

	// Assert
	if err != nil {
		t.Fatalf("list: %v", err)
	}
	counts := map[string]int{}
	for _, it := range items {
		counts[it.Name] = it.PlaceCount
	}
	if counts["cay"] != 1 || counts["lẩu"] != 1 || counts["nhật"] != 0 {
		t.Errorf("counts = %v", counts)
	}
}

func TestRenameUpdatesNameForEveryPlace(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	p := placeWithTags(t, client, "a", "hàn")
	source := byName(t, client, "hàn")

	// Act
	got, err := Rename(ctx, client, source.ID.String(), RenameInput{Name: "Hàn Quốc"})

	// Assert
	if err != nil {
		t.Fatalf("rename: %v", err)
	}
	if got.ID != source.ID || got.Name != "Hàn Quốc" {
		t.Errorf("got %+v", got)
	}
	names := client.Place.GetX(ctx, p).QueryTags().Select(tag.FieldName).StringsX(ctx)
	if len(names) != 1 || names[0] != "Hàn Quốc" {
		t.Errorf("place tags = %v", names)
	}
}

func TestRenameOntoExistingNameNeedsMergeThenRelinksWithoutDuplicates(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	both := placeWithTags(t, client, "both", "hàn quốc", "hàn")
	onlySource := placeWithTags(t, client, "only source", "hàn quốc")
	source := byName(t, client, "hàn quốc")
	target := byName(t, client, "hàn")

	// Act
	_, errConflict := Rename(ctx, client, source.ID.String(), RenameInput{Name: "HÀN"})
	merged, errMerge := Rename(ctx, client, source.ID.String(), RenameInput{Name: "HÀN", Merge: true})

	// Assert
	var conflict httpx.ConflictError
	if !errors.As(errConflict, &conflict) || conflict.Body.(conflictBody).Target.ID != target.ID {
		t.Fatalf("conflict err = %v", errConflict)
	}
	if errMerge != nil {
		t.Fatalf("merge: %v", errMerge)
	}
	if merged.ID != target.ID || merged.PlaceCount != 2 {
		t.Errorf("merged = %+v", merged)
	}
	if client.Tag.Query().Where(tag.ID(source.ID)).ExistX(ctx) {
		t.Error("source tag should be deleted")
	}
	for _, id := range []uuid.UUID{both, onlySource} {
		ids := client.Place.GetX(ctx, id).QueryTags().IDsX(ctx)
		if len(ids) != 1 || ids[0] != target.ID {
			t.Errorf("place %v tags = %v", id, ids)
		}
	}
}

func TestDeleteRemovesTagFromPlaces(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	p := placeWithTags(t, client, "a", "rẻ", "việt")
	re := byName(t, client, "rẻ")

	// Act
	err := Delete(ctx, client, re.ID.String())

	// Assert
	if err != nil {
		t.Fatalf("delete: %v", err)
	}
	names := client.Place.GetX(ctx, p).QueryTags().Select(tag.FieldName).StringsX(ctx)
	if len(names) != 1 || names[0] != "việt" {
		t.Errorf("place tags = %v", names)
	}
}

func TestShoppingTagsAreApart(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()

	// Act
	food, _, err := Create(ctx, client, CreateInput{Name: "hay sale"})
	if err != nil {
		t.Fatalf("create the same name for food: %v", err)
	}
	shopping, created, err := Create(ctx, client, CreateInput{Kind: "shopping", Name: "Hay Sale"})
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	shoppingTags, err := List(ctx, client, tag.KindShopping)
	if err != nil {
		t.Fatalf("list: %v", err)
	}
	foodTags, err := List(ctx, client, tag.KindFood)
	if err != nil {
		t.Fatalf("list: %v", err)
	}

	// Assert
	if created || shopping.ID == food.ID {
		t.Errorf("created %v, same tag %v; want the ready-made shopping tag, apart from the food one", created, shopping.ID == food.ID)
	}
	has := func(items []WithCount, name string) bool {
		return slices.ContainsFunc(items, func(it WithCount) bool { return it.Name == name })
	}
	for _, want := range []string{"quần áo", "đồ Tết", "quà", "mỹ phẩm"} {
		if !has(shoppingTags, want) || has(foodTags, want) {
			t.Errorf("tag %q must be a shopping tag only", want)
		}
	}
	if has(shoppingTags, "cơm") {
		t.Error("a food tag is among the shopping tags")
	}
}

func TestRenameDoesNotMergeWithATagOfAnotherKind(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	cheap, _, err := Create(ctx, client, CreateInput{Kind: "shopping", Name: "giá tốt"})
	if err != nil {
		t.Fatal(err)
	}

	// Act
	renamed, err := Rename(ctx, client, cheap.ID.String(), RenameInput{Name: "rẻ"})

	// Assert
	if err != nil || renamed.ID != cheap.ID {
		t.Fatalf("got %v, %v; want the same tag renamed", renamed, err)
	}
}

func TestUnknownKindOfTagIsRefused(t *testing.T) {
	client := setup(t)
	var fields httpx.FieldErrors
	if _, _, err := Create(context.Background(), client, CreateInput{Kind: "xe", Name: "xe"}); !errors.As(err, &fields) || fields["kind"] != "invalid" {
		t.Errorf("got %v, want kind invalid", err)
	}
}
