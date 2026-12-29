package photos

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"log/slog"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/droppedphoto"
	"github.com/baotoq/whatever-u-want/ent/mealphoto"
	"github.com/baotoq/whatever-u-want/internal/platform/bucket"
	"github.com/google/uuid"
)

const (
	MaxInDatabase = 750 << 20
	MaxInBucket   = 4 << 30
	dropsAtOnce   = 20
	saveWait      = 8 * time.Second
	moveWait      = 4 * time.Second
)

var errCopyDiffers = errors.New("the copy in the bucket differs")

func keys(id uuid.UUID) (large, small string) {
	return fmt.Sprintf("meals/%s/large.jpg", id), fmt.Sprintf("meals/%s/small.jpg", id)
}

func putBoth(ctx context.Context, files *bucket.Bucket, id uuid.UUID, large, small []byte) error {
	largeKey, smallKey := keys(id)
	if err := files.Put(ctx, largeKey, large); err != nil {
		return err
	}
	return files.Put(ctx, smallKey, small)
}

func deleteBoth(ctx context.Context, files *bucket.Bucket, id uuid.UUID) error {
	largeKey, smallKey := keys(id)
	return errors.Join(files.Delete(ctx, largeKey), files.Delete(ctx, smallKey))
}

func discard(ctx context.Context, files *bucket.Bucket, id uuid.UUID) {
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), moveWait)
	defer cancel()
	if err := deleteBoth(ctx, files, id); err != nil {
		slog.WarnContext(ctx, "a photo that was not saved stays in the bucket", "photo", id, "error", err)
	}
}

func moveToBucket(ctx context.Context, client *ent.Client, files *bucket.Bucket, id uuid.UUID) error {
	ctx, cancel := context.WithTimeout(ctx, moveWait)
	defer cancel()
	p, err := client.MealPhoto.Query().
		Where(mealphoto.ID(id), mealphoto.LargeNotNil()).
		Select(mealphoto.FieldID, mealphoto.FieldLarge, mealphoto.FieldSmall).
		Only(ctx)
	if ent.IsNotFound(err) {
		return nil
	}
	if err != nil {
		return err
	}
	if err := putBoth(ctx, files, id, p.Large, p.Small); err != nil {
		return err
	}
	largeKey, smallKey := keys(id)
	for key, want := range map[string][]byte{largeKey: p.Large, smallKey: p.Small} {
		got, err := files.Get(ctx, key)
		if err != nil {
			return err
		}
		if !bytes.Equal(got, want) {
			return errCopyDiffers
		}
	}
	n, err := client.MealPhoto.Update().Where(mealphoto.ID(id), mealphoto.LargeNotNil()).ClearLarge().ClearSmall().Save(ctx)
	if err != nil || n > 0 {
		return err
	}
	kept, err := client.MealPhoto.Query().Where(mealphoto.ID(id)).Exist(ctx)
	if err == nil && !kept {
		discard(ctx, files, id)
	}
	return err
}

// Purge deletes from the bucket the photos whose rows are gone; a database trigger lists them.
func Purge(ctx context.Context, client *ent.Client, files *bucket.Bucket) error {
	if !files.Writable() {
		return nil
	}
	ctx, cancel := context.WithTimeout(ctx, moveWait)
	defer cancel()
	ids, err := client.DroppedPhoto.Query().Limit(dropsAtOnce).IDs(ctx)
	if err != nil {
		return err
	}
	for _, id := range ids {
		if err := deleteBoth(ctx, files, id); err != nil {
			return err
		}
		if _, err := client.DroppedPhoto.Delete().Where(droppedphoto.ID(id)).Exec(ctx); err != nil {
			return err
		}
	}
	return nil
}
