package photos

import (
	"bytes"
	"context"
	"errors"
	"testing"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/mealphoto"
	"github.com/baotoq/whatever-u-want/internal/platform/bucket/buckettest"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

func inDatabase(client *ent.Client) int {
	return client.MealPhoto.Query().Where(mealphoto.LargeNotNil()).CountX(context.Background())
}

func TestANewPhotoGoesToTheBucketAndIsDeletedThereWithItsMeal(t *testing.T) {
	// Arrange
	client, placeID := setup(t)
	ctx := context.Background()
	server := buckettest.New(t)
	files := server.Bucket()
	meal := addMeal(client, placeID, t0)
	first, err1 := Save(ctx, client, files, anh, meal.String(), upload(t), t0)

	// Act
	second, err2 := Save(ctx, client, files, em, meal.String(), upload(t), t0)
	purged := Purge(ctx, client, files)

	// Assert
	if err := errors.Join(err1, err2, purged); err != nil {
		t.Fatalf("Save and Purge: %v", err)
	}
	if n := inDatabase(client); n != 0 || len(server.Keys()) != 2 {
		t.Errorf("%d in the database, bucket has %v; want only the two sizes of the second", n, server.Keys())
	}
	if _, err := Read(ctx, client, files, first.ID.String(), false); !errors.Is(err, httpx.ErrNotFound) {
		t.Errorf("replaced photo err = %v, want ErrNotFound", err)
	}
	large, err1 := Read(ctx, client, files, second.ID.String(), false)
	small, err2 := Read(ctx, client, files, second.ID.String(), true)
	if err1 != nil || err2 != nil || len(large) == 0 || len(small) == 0 || bytes.Equal(large, small) {
		t.Errorf("read %d and %d bytes, %v, %v", len(large), len(small), err1, err2)
	}

	// Act
	client.Pick.DeleteOneID(meal).ExecX(ctx)
	purged = Purge(ctx, client, files)

	// Assert
	if purged != nil || len(server.Keys()) != 0 {
		t.Errorf("after the meal is deleted: %v, bucket has %v", purged, server.Keys())
	}
}

func TestAnOldPhotoMovesWhenItIsOpened(t *testing.T) {
	// Arrange
	client, placeID := setup(t)
	ctx := context.Background()
	server := buckettest.New(t)
	old, err := Save(ctx, client, nil, anh, addMeal(client, placeID, t0).String(), upload(t), t0)
	if err != nil {
		t.Fatalf("Save: %v", err)
	}
	want, _ := Read(ctx, client, nil, old.ID.String(), false)

	// Act
	preview, err1 := Read(ctx, client, server.ReadOnly(), old.ID.String(), false)
	keptByPreview := inDatabase(client)
	server.Break(true)
	broken, err2 := Read(ctx, client, server.Bucket(), old.ID.String(), false)
	keptWhenBroken := inDatabase(client)
	server.Break(false)
	moving, err3 := Read(ctx, client, server.Bucket(), old.ID.String(), false)
	moved, err4 := Read(ctx, client, server.Bucket(), old.ID.String(), false)

	// Assert
	if err := errors.Join(err1, err2, err3, err4); err != nil {
		t.Fatalf("Read: %v", err)
	}
	for name, got := range map[string][]byte{"preview": preview, "broken": broken, "moving": moving, "moved": moved} {
		if !bytes.Equal(got, want) {
			t.Errorf("%s: photo differs", name)
		}
	}
	if keptByPreview != 1 || keptWhenBroken != 1 || inDatabase(client) != 0 || len(server.Keys()) != 2 {
		t.Errorf("in the database: preview %d, broken %d, moved %d; bucket %v", keptByPreview, keptWhenBroken, inDatabase(client), server.Keys())
	}
}

func TestAPhotoIsKeptInTheDatabaseWhenTheBucketFails(t *testing.T) {
	// Arrange
	client, placeID := setup(t)
	ctx := context.Background()
	server := buckettest.New(t)
	server.Break(true)

	// Act
	saved, err := Save(ctx, client, server.Bucket(), anh, addMeal(client, placeID, t0).String(), upload(t), t0)

	// Assert
	if err != nil || inDatabase(client) != 1 {
		t.Fatalf("Save: %v, %d in the database", err, inDatabase(client))
	}
	if data, err := Read(ctx, client, nil, saved.ID.String(), true); err != nil || len(data) == 0 {
		t.Errorf("Read: %d bytes, %v", len(data), err)
	}
}

func TestARefusedPhotoLeavesNothingInTheBucket(t *testing.T) {
	// Arrange
	client, placeID := setup(t)
	ctx := context.Background()
	server := buckettest.New(t)
	client.MealPhoto.Create().SetPickID(addMeal(client, placeID, t0)).SetAddedBy(1).SetBytes(MaxInBucket).ExecX(ctx)

	// Act
	_, full := Save(ctx, client, server.Bucket(), anh, addMeal(client, placeID, t0).String(), upload(t), t0)
	_, gone := Save(ctx, client, server.Bucket(), anh, uuid.NewString(), upload(t), t0)

	// Assert
	if !errors.Is(full, ErrStorageFull) || !errors.Is(gone, httpx.ErrNotFound) {
		t.Errorf("errors = %v and %v, want ErrStorageFull and ErrNotFound", full, gone)
	}
	if len(server.Keys()) != 0 {
		t.Errorf("bucket has %v", server.Keys())
	}
}
