package photos

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/places"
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

func TestAPlacesOwnPhotoIsReplacedAndRemovedWithoutTouchingMeals(t *testing.T) {
	// Arrange
	client, placeID := setup(t)
	ctx := context.Background()
	server := buckettest.New(t)
	files := server.Bucket()
	meal, err := Save(ctx, client, files, anh, addMeal(client, placeID, t0).String(), upload(t), t0)
	if err != nil {
		t.Fatalf("Save: %v", err)
	}
	shown := func() (own, picture string) {
		p, err := places.Get(ctx, client, placeID.String(), t0)
		if err != nil || p.Picture == nil {
			t.Fatalf("Get: %+v, %v", p, err)
		}
		if p.OwnPicture != nil {
			own = *p.OwnPicture
		}
		return own, *p.Picture
	}
	mealPicture := "/api/photos/" + meal.ID.String()

	// Act
	first, err1 := SaveForPlace(ctx, client, files, anh, placeID.String(), upload(t), t0)
	second, err2 := SaveForPlace(ctx, client, files, em, placeID.String(), upload(t), t0)
	err3 := Purge(ctx, client, files)

	// Assert
	if err := errors.Join(err1, err2, err3); err != nil {
		t.Fatalf("SaveForPlace and Purge: %v", err)
	}
	want := "/api/photos/" + second.String()
	if own, picture := shown(); own != want || picture != want {
		t.Errorf("own %q, picture %q; want %q for both", own, picture, want)
	}
	if _, err := Read(ctx, client, files, first.String(), false); !errors.Is(err, httpx.ErrNotFound) {
		t.Errorf("replaced photo err = %v, want ErrNotFound", err)
	}
	if data, err := Read(ctx, client, files, second.String(), true); err != nil || len(data) == 0 {
		t.Errorf("read %d bytes, %v", len(data), err)
	}
	if items, err := ForPlace(ctx, client, placeID.String()); err != nil || len(items) != 1 || items[0].ID != meal.ID {
		t.Errorf("photos of meals = %+v, %v; want only the meal's", items, err)
	}

	// Act
	err1 = RemoveFromPlace(ctx, client, placeID.String())
	err2 = Purge(ctx, client, files)

	// Assert
	if err := errors.Join(err1, err2); err != nil {
		t.Fatalf("RemoveFromPlace and Purge: %v", err)
	}
	if own, picture := shown(); own != "" || picture != mealPicture {
		t.Errorf("own %q, picture %q; want none and %q", own, picture, mealPicture)
	}
	if len(server.Keys()) != 2 {
		t.Errorf("bucket has %v, want the meal's two sizes", server.Keys())
	}
	if err := RemoveFromPlace(ctx, client, placeID.String()); !errors.Is(err, httpx.ErrNotFound) {
		t.Errorf("second removal err = %v, want ErrNotFound", err)
	}
}

func TestAPlacesOwnPhotoNeedsAPlaceInTheList(t *testing.T) {
	// Arrange
	client, placeID := setup(t)
	ctx := context.Background()
	client.Place.UpdateOneID(placeID).SetRemovedAt(t0).ExecX(ctx)

	for name, id := range map[string]string{"removed": placeID.String(), "unknown": uuid.NewString(), "not an ID": "x"} {
		t.Run(name, func(t *testing.T) {
			// Act
			_, err := SaveForPlace(ctx, client, nil, anh, id, upload(t), t0)

			// Assert
			if !errors.Is(err, httpx.ErrNotFound) {
				t.Errorf("err = %v, want ErrNotFound", err)
			}
		})
	}
}
