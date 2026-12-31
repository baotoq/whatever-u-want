package photos

import (
	"context"
	"errors"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/bucket"
	"github.com/baotoq/whatever-u-want/internal/platform/bucket/buckettest"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

var (
	t0  = time.Date(2026, 12, 22, 10, 0, 0, 0, time.UTC)
	anh = auth.Partner{ID: 1, DisplayName: "Anh"}
	em  = auth.Partner{ID: 2, DisplayName: "Em"}
)

func setup(t *testing.T) (*ent.Client, uuid.UUID) {
	t.Helper()
	client := dbtest.New(t)
	ctx := context.Background()
	for _, p := range []auth.Partner{anh, em} {
		client.Partner.Create().SetID(p.ID).SetDisplayName(p.DisplayName).SetPasscodeHash("unused").ExecX(ctx)
	}
	place := client.Place.Create().SetName("Phở Thìn").SetNameKey("pho thin").SetCreatedBy(1).SetUpdatedBy(1).SaveX(ctx)
	return client, place.ID
}

func addMeal(client *ent.Client, placeID uuid.UUID, at time.Time) uuid.UUID {
	return client.Pick.Create().SetPlaceID(placeID).SetPickedBy(1).SetPickedAt(at).SaveX(context.Background()).ID
}

func upload(t *testing.T) Upload {
	return Upload{Large: jpegOf(t, 400, 300), Small: jpegOf(t, 320, 240)}
}

func TestSaveReplacesTheMealsPhoto(t *testing.T) {
	// Arrange
	client, placeID := setup(t)
	ctx := context.Background()
	meal := addMeal(client, placeID, t0)
	first, err := Save(ctx, client, nil, anh, meal.String(), upload(t), t0)
	if err != nil {
		t.Fatalf("Save: %v", err)
	}

	// Act
	second, err := Save(ctx, client, nil, em, meal.String(), upload(t), t0.Add(time.Minute))

	// Assert
	if err != nil {
		t.Fatalf("Save again: %v", err)
	}
	if second.ID == first.ID || second.By != em || second.Day != "2026-12-22" {
		t.Errorf("second = %+v", second)
	}
	if _, err := Read(ctx, client, nil, first.ID.String(), false); !errors.Is(err, httpx.ErrNotFound) {
		t.Errorf("old photo err = %v, want ErrNotFound", err)
	}
	if n := client.MealPhoto.Query().CountX(ctx); n != 1 {
		t.Errorf("%d photos stored, want 1", n)
	}
}

func TestAFailedReplacementKeepsTheOldPhoto(t *testing.T) {
	// Arrange
	client, placeID := setup(t)
	ctx := context.Background()
	meal := addMeal(client, placeID, t0)
	old, err := Save(ctx, client, nil, anh, meal.String(), upload(t), t0)
	if err != nil {
		t.Fatalf("Save: %v", err)
	}
	other := addMeal(client, placeID, t0)
	client.MealPhoto.Create().SetPickID(other).SetAddedBy(1).SetLarge([]byte{1}).SetSmall([]byte{1}).SetBytes(MaxInDatabase).ExecX(ctx)

	// Act
	_, full := Save(ctx, client, nil, em, meal.String(), upload(t), t0)

	// Assert
	if !errors.Is(full, ErrStorageFull) {
		t.Errorf("err = %v, want ErrStorageFull", full)
	}
	if _, err := Read(ctx, client, nil, old.ID.String(), true); err != nil {
		t.Errorf("old photo: %v", err)
	}
}

func TestPhotosGoWithTheLockInButStayWithARemovedPlace(t *testing.T) {
	// Arrange
	client, placeID := setup(t)
	ctx := context.Background()
	older, newer := addMeal(client, placeID, t0.Add(-48*time.Hour)), addMeal(client, placeID, t0)
	for _, meal := range []uuid.UUID{older, newer} {
		if _, err := Save(ctx, client, nil, anh, meal.String(), upload(t), t0); err != nil {
			t.Fatalf("Save: %v", err)
		}
	}
	addMeal(client, placeID, t0.Add(time.Hour))
	client.Place.UpdateOneID(placeID).SetRemovedAt(t0).SetRemovedBy(1).ExecX(ctx)

	// Act
	before, err := ForPlace(ctx, client, placeID.String())
	if err != nil {
		t.Fatalf("ForPlace: %v", err)
	}
	client.Pick.DeleteOneID(newer).ExecX(ctx)
	after, err := ForPlace(ctx, client, placeID.String())

	// Assert
	if len(before) != 2 || before[0].PickID != newer || before[1].PickID != older {
		t.Errorf("before = %+v, want the newer meal first", before)
	}
	if err != nil || len(after) != 1 || after[0].PickID != older {
		t.Errorf("after = %+v, %v", after, err)
	}
	if n := client.MealPhoto.Query().CountX(ctx); n != 1 {
		t.Errorf("%d photos stored, want 1", n)
	}
}

func TestSaveNeedsAnExistingLockIn(t *testing.T) {
	// Arrange
	client, _ := setup(t)

	// Act
	_, err := Save(context.Background(), client, nil, anh, uuid.NewString(), upload(t), t0)

	// Assert
	if !errors.Is(err, httpx.ErrNotFound) {
		t.Errorf("err = %v, want ErrNotFound", err)
	}
}

func picturesOf(t *testing.T, client *ent.Client, placeID uuid.UUID) (own []string, picture string) {
	t.Helper()
	p, err := places.Get(context.Background(), client, placeID.String(), t0)
	if err != nil {
		t.Fatalf("Get: %v", err)
	}
	if p.Picture != nil {
		picture = *p.Picture
	}
	return p.OwnPictures, picture
}

func addPictures(t *testing.T, client *ent.Client, files *bucket.Bucket, placeID uuid.UUID, n int) []string {
	t.Helper()
	addresses := make([]string, n)
	for i := range addresses {
		id, err := AddToPlace(context.Background(), client, files, anh, placeID.String(), uuid.NewString(), upload(t), t0.Add(time.Duration(i)*time.Second))
		if err != nil {
			t.Fatalf("AddToPlace: %v", err)
		}
		addresses[i] = "/api/photos/" + id.String()
	}
	return addresses
}

func pictureID(address string) string { return strings.TrimPrefix(address, "/api/photos/") }

func TestAPlaceKeepsAllItsPicturesWithoutTouchingMeals(t *testing.T) {
	// Arrange
	client, placeID := setup(t)
	ctx := context.Background()
	server := buckettest.New(t)
	files := server.Bucket()
	meal, err := Save(ctx, client, files, anh, addMeal(client, placeID, t0).String(), upload(t), t0)
	if err != nil {
		t.Fatalf("Save: %v", err)
	}

	// Act
	added := addPictures(t, client, files, placeID, 3)

	// Assert
	if own, picture := picturesOf(t, client, placeID); !slices.Equal(own, added) || picture != added[0] {
		t.Errorf("own %v, picture %q; want %v with the first shown", own, picture, added)
	}
	for _, address := range added {
		if data, err := Read(ctx, client, files, pictureID(address), true); err != nil || len(data) == 0 {
			t.Errorf("%s: read %d bytes, %v", address, len(data), err)
		}
	}
	if items, err := ForPlace(ctx, client, placeID.String()); err != nil || len(items) != 1 || items[0].ID != meal.ID {
		t.Errorf("photos of meals = %+v, %v; want only the meal's", items, err)
	}

	// Act
	err1 := RemoveFromPlace(ctx, client, placeID.String(), pictureID(added[0]))
	err2 := Purge(ctx, client, files)

	// Assert
	if err := errors.Join(err1, err2); err != nil {
		t.Fatalf("RemoveFromPlace and Purge: %v", err)
	}
	if own, picture := picturesOf(t, client, placeID); !slices.Equal(own, added[1:]) || picture != added[1] {
		t.Errorf("own %v, picture %q; want %v with the first shown", own, picture, added[1:])
	}
	if n := len(server.Keys()); n != 6 {
		t.Errorf("bucket has %d files, want two for the meal and each picture left", n)
	}
	if err := RemoveFromPlace(ctx, client, placeID.String(), pictureID(added[0])); !errors.Is(err, httpx.ErrNotFound) {
		t.Errorf("second removal err = %v, want ErrNotFound", err)
	}

	// Act
	err1 = RemoveFromPlace(ctx, client, placeID.String(), pictureID(added[1]))
	err2 = RemoveFromPlace(ctx, client, placeID.String(), pictureID(added[2]))

	// Assert
	if err := errors.Join(err1, err2); err != nil {
		t.Fatalf("RemoveFromPlace: %v", err)
	}
	if own, picture := picturesOf(t, client, placeID); own == nil || len(own) != 0 || picture != "/api/photos/"+meal.ID.String() {
		t.Errorf("own %v, picture %q; want an empty list and the meal's", own, picture)
	}
}

func TestTheChosenCoverIsShownFirstAlsoAfterMorePictures(t *testing.T) {
	// Arrange
	client, placeID := setup(t)
	ctx := context.Background()
	added := addPictures(t, client, nil, placeID, 3)

	// Act
	err1 := SetCover(ctx, client, placeID.String(), pictureID(added[1]), t0)
	err2 := SetCover(ctx, client, placeID.String(), pictureID(added[2]), t0.Add(time.Second))
	later := addPictures(t, client, nil, placeID, 1)

	// Assert
	if err := errors.Join(err1, err2); err != nil {
		t.Fatalf("SetCover: %v", err)
	}
	own, picture := picturesOf(t, client, placeID)
	if picture != added[2] || own[0] != added[2] || len(own) != 4 || !slices.Contains(own, later[0]) {
		t.Errorf("own %v, picture %q; want four with %q first", own, picture, added[2])
	}
}

func TestAPictureSentTwiceIsAddedOnce(t *testing.T) {
	// Arrange
	client, placeID := setup(t)
	ctx := context.Background()
	server := buckettest.New(t)
	key := uuid.NewString()

	// Act
	first, err1 := AddToPlace(ctx, client, server.Bucket(), anh, placeID.String(), key, upload(t), t0)
	second, err2 := AddToPlace(ctx, client, server.Bucket(), anh, placeID.String(), key, upload(t), t0)

	// Assert
	if err := errors.Join(err1, err2); err != nil {
		t.Fatalf("AddToPlace: %v", err)
	}
	if own, _ := picturesOf(t, client, placeID); first != second || len(own) != 1 {
		t.Errorf("ids %s and %s, own %v; want one picture", first, second, own)
	}
	if n := len(server.Keys()); n != 2 {
		t.Errorf("bucket has %d files, want 2", n)
	}
	if data, err := Read(ctx, client, server.Bucket(), first.String(), false); err != nil || len(data) == 0 {
		t.Errorf("read %d bytes, %v", len(data), err)
	}
}

func TestAPlaceTakesNoMoreThanTheLimit(t *testing.T) {
	// Arrange
	client, placeID := setup(t)
	ctx := context.Background()
	for range MaxPerPlace {
		client.MealPhoto.Create().SetPlaceID(placeID).SetAddedBy(1).SetLarge([]byte{1}).SetSmall([]byte{1}).SetBytes(2).ExecX(ctx)
	}

	// Act
	_, err := AddToPlace(ctx, client, nil, anh, placeID.String(), uuid.NewString(), upload(t), t0)

	// Assert
	var conflict httpx.ConflictError
	if !errors.As(err, &conflict) {
		t.Errorf("err = %v, want a conflict", err)
	}
	if own, _ := picturesOf(t, client, placeID); len(own) != MaxPerPlace {
		t.Errorf("%d pictures, want %d", len(own), MaxPerPlace)
	}
}

func TestPicturesNeedAPlaceInTheListAndAKey(t *testing.T) {
	// Arrange
	client, placeID := setup(t)
	ctx := context.Background()
	_, keyErr := AddToPlace(ctx, client, nil, anh, placeID.String(), "x", upload(t), t0)
	picture := pictureID(addPictures(t, client, nil, placeID, 1)[0])
	other := client.Place.Create().SetName("Bún").SetNameKey("bun").SetCreatedBy(1).SetUpdatedBy(1).SaveX(ctx).ID.String()
	client.Place.UpdateOneID(placeID).SetRemovedAt(t0).ExecX(ctx)

	// Assert
	var fields httpx.FieldErrors
	if !errors.As(keyErr, &fields) || fields["key"] == "" {
		t.Errorf("without a key err = %v, want a field error", keyErr)
	}

	for name, id := range map[string]string{"removed": placeID.String(), "unknown": uuid.NewString(), "not an ID": "x"} {
		t.Run(name, func(t *testing.T) {
			// Act
			_, addErr := AddToPlace(ctx, client, nil, anh, id, uuid.NewString(), upload(t), t0)
			coverErr := SetCover(ctx, client, id, picture, t0)

			// Assert
			if !errors.Is(addErr, httpx.ErrNotFound) || !errors.Is(coverErr, httpx.ErrNotFound) {
				t.Errorf("errors = %v and %v, want ErrNotFound", addErr, coverErr)
			}
		})
	}
	t.Run("another place", func(t *testing.T) {
		// Act
		coverErr := SetCover(ctx, client, other, picture, t0)
		removeErr := RemoveFromPlace(ctx, client, other, picture)

		// Assert
		if !errors.Is(coverErr, httpx.ErrNotFound) || !errors.Is(removeErr, httpx.ErrNotFound) {
			t.Errorf("errors = %v and %v, want ErrNotFound", coverErr, removeErr)
		}
	})
}
