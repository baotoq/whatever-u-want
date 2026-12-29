package photos

import (
	"context"
	"errors"
	"log/slog"
	"time"

	"entgo.io/ent/dialect/sql"
	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/mealphoto"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/predicate"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/bucket"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

var ErrStorageFull = errors.New("photo storage full")

type Photo struct {
	ID     uuid.UUID    `json:"id"`
	PickID uuid.UUID    `json:"pickId"`
	Day    string       `json:"day"`
	By     auth.Partner `json:"by"`
}

type Upload struct {
	Large []byte
	Small []byte
}

func WithoutImages(q *ent.MealPhotoQuery) {
	q.WithAdder().Select(mealphoto.FieldID, mealphoto.FieldPickID, mealphoto.FieldAddedBy)
}

func Describe(p *ent.MealPhoto, pickedAt time.Time) Photo {
	return Photo{
		ID:     p.ID,
		PickID: *p.PickID,
		Day:    pickedAt.In(places.Vietnam).Format(time.DateOnly),
		By:     auth.Partner{ID: p.Edges.Adder.ID, DisplayName: p.Edges.Adder.DisplayName},
	}
}

func ForMeal(ctx context.Context, client *ent.Client, pickID uuid.UUID, pickedAt time.Time) (*Photo, error) {
	q := client.MealPhoto.Query().Where(mealphoto.PickID(pickID))
	WithoutImages(q)
	row, err := q.Only(ctx)
	if ent.IsNotFound(err) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	photo := Describe(row, pickedAt)
	return &photo, nil
}

func Save(ctx context.Context, client *ent.Client, files *bucket.Bucket, partner auth.Partner, rawPickID string, up Upload, now time.Time) (Photo, error) {
	pickID, err := uuid.Parse(rawPickID)
	if err != nil {
		return Photo{}, httpx.ErrNotFound
	}
	var meal *ent.Pick
	row, err := store(ctx, client, files, up, func(tx *ent.Tx) (*ent.MealPhotoCreate, error) {
		if meal, err = tx.Pick.Query().Where(pick.ID(pickID)).ForUpdate().Only(ctx); err != nil {
			return nil, err
		}
		if _, err := tx.MealPhoto.Delete().Where(mealphoto.PickID(pickID)).Exec(ctx); err != nil {
			return nil, err
		}
		return tx.MealPhoto.Create().SetPickID(pickID).SetAddedBy(partner.ID).SetAddedAt(now), nil
	})
	if err != nil {
		return Photo{}, err
	}
	row.Edges.Adder = &ent.Partner{ID: partner.ID, DisplayName: partner.DisplayName}
	return Describe(row, meal.PickedAt), nil
}

// SaveForPlace keeps the picture a partner chose for a place, which is not tied to a meal.
func SaveForPlace(ctx context.Context, client *ent.Client, files *bucket.Bucket, partner auth.Partner, rawPlaceID string, up Upload, now time.Time) (uuid.UUID, error) {
	placeID, err := uuid.Parse(rawPlaceID)
	if err != nil {
		return uuid.Nil, httpx.ErrNotFound
	}
	row, err := store(ctx, client, files, up, func(tx *ent.Tx) (*ent.MealPhotoCreate, error) {
		if _, err := tx.Place.Query().Where(place.ID(placeID), place.RemovedAtIsNil()).ForUpdate().Only(ctx); err != nil {
			return nil, err
		}
		if _, err := tx.MealPhoto.Delete().Where(mealphoto.PlaceID(placeID)).Exec(ctx); err != nil {
			return nil, err
		}
		return tx.MealPhoto.Create().SetPlaceID(placeID).SetAddedBy(partner.ID).SetAddedAt(now), nil
	})
	if err != nil {
		return uuid.Nil, err
	}
	return row.ID, nil
}

// store checks a photo and writes it. replace locks the owner, deletes its old photo and starts the new row.
func store(ctx context.Context, client *ent.Client, files *bucket.Bucket, up Upload, replace func(*ent.Tx) (*ent.MealPhotoCreate, error)) (*ent.MealPhoto, error) {
	large, small, err := prepare(up)
	if err != nil {
		return nil, err
	}

	id, err := uuid.NewV7()
	if err != nil {
		return nil, err
	}
	inBucket, saved := files.Writable(), false
	if inBucket {
		defer func() {
			if !saved {
				discard(ctx, files, id)
			}
		}()
		wait, cancel := context.WithTimeout(ctx, saveWait)
		defer cancel()
		if err := putBoth(wait, files, id, large, small); err != nil {
			slog.WarnContext(ctx, "photo kept in the database, the bucket failed", "error", err)
			inBucket = false
		}
	}

	tx, err := client.Tx(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

	create, err := replace(tx)
	if ent.IsNotFound(err) {
		return nil, httpx.ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	size := len(large) + len(small)
	used, err := usedBytes(ctx, tx, inBucket)
	if err != nil {
		return nil, err
	}
	room := MaxInDatabase
	if inBucket {
		room = MaxInBucket
	}
	if used+size > room {
		return nil, ErrStorageFull
	}
	create.SetID(id).SetBytes(size)
	if !inBucket {
		create.SetLarge(large).SetSmall(small)
	}
	row, err := create.Save(ctx)
	if err != nil {
		return nil, err
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	saved = inBucket
	return row, nil
}

func prepare(up Upload) (large, small []byte, err error) {
	fields := httpx.FieldErrors{}
	if len(up.Large) > maxLargeInput {
		fields["large"] = "too_large"
	} else if large, err = reencode(up.Large, largeSide, maxLargeBytes); err != nil {
		fields["large"] = fieldCode(err)
	}
	if small, err = reencode(up.Small, smallSide, maxSmallBytes); err != nil {
		fields["small"] = fieldCode(err)
	}
	if len(fields) > 0 {
		return nil, nil, fields
	}
	return large, small, nil
}

func fieldCode(err error) string {
	if errors.Is(err, errTooLarge) {
		return "too_large"
	}
	return "invalid"
}

func usedBytes(ctx context.Context, tx *ent.Tx, inBucket bool) (int, error) {
	var rows []struct {
		Total int `json:"total"`
	}
	where := mealphoto.LargeNotNil()
	if inBucket {
		where = mealphoto.LargeIsNil()
	}
	err := tx.MealPhoto.Query().
		Where(where).
		Modify(func(s *sql.Selector) { s.Select("COALESCE(SUM(" + s.C(mealphoto.FieldBytes) + "), 0) AS total") }).
		Scan(ctx, &rows)
	if err != nil {
		return 0, err
	}
	return rows[0].Total, nil
}

func Remove(ctx context.Context, client *ent.Client, rawPickID string) error {
	return remove(ctx, client, rawPickID, mealphoto.PickID)
}

func RemoveFromPlace(ctx context.Context, client *ent.Client, rawPlaceID string) error {
	return remove(ctx, client, rawPlaceID, mealphoto.PlaceID)
}

func remove(ctx context.Context, client *ent.Client, rawID string, of func(uuid.UUID) predicate.MealPhoto) error {
	id, err := uuid.Parse(rawID)
	if err != nil {
		return httpx.ErrNotFound
	}
	n, err := client.MealPhoto.Delete().Where(of(id)).Exec(ctx)
	if err != nil {
		return err
	}
	if n == 0 {
		return httpx.ErrNotFound
	}
	return nil
}

func Read(ctx context.Context, client *ent.Client, files *bucket.Bucket, rawID string, small bool) ([]byte, error) {
	id, err := uuid.Parse(rawID)
	if err != nil {
		return nil, httpx.ErrNotFound
	}
	column := mealphoto.FieldLarge
	if small {
		column = mealphoto.FieldSmall
	}
	p, err := client.MealPhoto.Query().Where(mealphoto.ID(id)).Select(mealphoto.FieldID, column).Only(ctx)
	if ent.IsNotFound(err) {
		return nil, httpx.ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	data := p.Large
	largeKey, key := keys(id)
	if small {
		data = p.Small
	} else {
		key = largeKey
	}
	if data == nil {
		if data, err = files.Get(ctx, key); errors.Is(err, bucket.ErrMissing) {
			slog.ErrorContext(ctx, "photo missing from the bucket", "photo", id)
			return nil, httpx.ErrNotFound
		}
		return data, err
	}
	if files.Writable() {
		if err := moveToBucket(ctx, client, files, id); err != nil {
			slog.WarnContext(ctx, "photo stays in the database, the bucket failed", "photo", id, "error", err)
		}
	}
	return data, nil
}

func ForPlace(ctx context.Context, client *ent.Client, rawPlaceID string) ([]Photo, error) {
	placeID, err := uuid.Parse(rawPlaceID)
	if err != nil {
		return nil, httpx.ErrNotFound
	}
	exists, err := client.Place.Query().Where(place.ID(placeID)).Exist(ctx)
	if err != nil {
		return nil, err
	}
	if !exists {
		return nil, httpx.ErrNotFound
	}
	meals, err := client.Pick.Query().
		Where(pick.PlaceID(placeID), pick.HasPhoto()).
		WithPhoto(WithoutImages).
		Order(ent.Desc(pick.FieldPickedAt), ent.Desc(pick.FieldID)).
		All(ctx)
	if err != nil {
		return nil, err
	}
	items := make([]Photo, 0, len(meals))
	for _, m := range meals {
		if m.Edges.Photo != nil {
			items = append(items, Describe(m.Edges.Photo, m.PickedAt))
		}
	}
	return items, nil
}
