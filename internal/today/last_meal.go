package today

import (
	"context"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/predicate"
	"github.com/baotoq/whatever-u-want/ent/rating"
	"github.com/baotoq/whatever-u-want/internal/photos"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

const (
	lastMealDays = 7
	partners     = 2
)

type LastMeal struct {
	PickID    uuid.UUID       `json:"pickId"`
	Day       string          `json:"day"`
	PlaceID   uuid.UUID       `json:"placeId"`
	PlaceName string          `json:"placeName"`
	HasPhoto  bool            `json:"hasPhoto"`
	Photo     *photos.Photo   `json:"photo"`
	CanRate   bool            `json:"canRate"`
	Ratings   []places.Rating `json:"ratings"`
}

type UndoRating struct {
	By       int     `json:"by"`
	Value    string  `json:"value"`
	Replaced *string `json:"replaced"`
}

type Undo struct {
	PlaceID  uuid.UUID    `json:"placeId"`
	At       time.Time    `json:"at"`
	By       int          `json:"by"`
	AgreedAt *time.Time   `json:"agreedAt"`
	Meal     *pick.Meal   `json:"meal"`
	Marked   bool         `json:"marked"`
	Ratings  []UndoRating `json:"ratings"`
}

func mealsOfLastDays(now time.Time) []predicate.Pick {
	today := startOfDay(now)
	return []predicate.Pick{
		pick.PickedAtGTE(today.AddDate(0, 0, -lastMealDays)),
		pick.PickedAtLT(today),
		eaten,
	}
}

func readLastMeal(ctx context.Context, client *ent.Client, now time.Time) (*LastMeal, error) {
	row, err := client.Pick.Query().
		Where(mealsOfLastDays(now)...).
		Where(pick.HasPlaceWith(place.RemovedAtIsNil())).
		Order(ent.Desc(pick.FieldPickedAt)).
		WithPlace(func(q *ent.PlaceQuery) { q.WithRatings(places.WithRatings) }).
		First(ctx)
	if ent.IsNotFound(err) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	p := row.Edges.Place
	last := &LastMeal{
		PickID:    row.ID,
		Day:       dayOf(row.PickedAt),
		PlaceID:   p.ID,
		PlaceName: p.Name,
		CanRate:   p.Status != place.StatusBlacklisted,
		Ratings:   places.RatingsOf(p),
	}
	done := !last.CanRate || ratedByBoth(p, startOfDay(row.PickedAt))
	if done && last.Day != dayOf(now.AddDate(0, 0, -1)) {
		return nil, nil
	}
	if last.Photo, err = photos.ForMeal(ctx, client, row.ID, row.PickedAt); err != nil {
		return nil, err
	}
	last.HasPhoto = last.Photo != nil
	return last, nil
}

func ratedByBoth(p *ent.Place, since time.Time) bool {
	n := 0
	for _, r := range p.Edges.Ratings {
		if !r.RatedAt.Before(since) {
			n++
		}
	}
	return n == partners
}

func NotGone(ctx context.Context, client *ent.Client, rawPickID string, now time.Time) (Undo, error) {
	id, err := uuid.Parse(rawPickID)
	if err != nil {
		return Undo{}, httpx.ErrNotFound
	}
	tx, err := client.Tx(ctx)
	if err != nil {
		return Undo{}, err
	}
	defer func() { _ = tx.Rollback() }()

	row, err := tx.Pick.Query().Where(mealsOfLastDays(now)...).Where(pick.ID(id)).ForUpdate().Only(ctx)
	if ent.IsNotFound(err) {
		return Undo{}, httpx.ErrNotFound
	}
	if err != nil {
		return Undo{}, err
	}
	undo := Undo{PlaceID: row.PlaceID, At: row.PickedAt.UTC(), By: row.PickedBy, AgreedAt: row.AgreedAt, Meal: row.Meal}
	if undo.Ratings, err = takeBackRatings(ctx, tx, row.ID); err != nil {
		return Undo{}, err
	}
	if err := tx.Pick.DeleteOne(row).Exec(ctx); err != nil {
		return Undo{}, err
	}
	if row.Outcome == pick.OutcomeMarked {
		n, err := tx.Place.Update().
			Where(
				place.ID(row.PlaceID),
				place.StatusEQ(place.StatusBeenThere),
				place.Regular(false),
				place.Not(place.HasPicksWith(pick.OutcomeEQ(pick.OutcomeMarked))),
			).
			SetStatus(place.StatusWantToTry).
			Save(ctx)
		if err != nil {
			return Undo{}, err
		}
		undo.Marked = n > 0
	}
	return undo, tx.Commit()
}

func UndoNotGone(ctx context.Context, client *ent.Client, undo Undo, now time.Time) error {
	today := startOfDay(now)
	if undo.At.Before(today.AddDate(0, 0, -lastMealDays)) || !undo.At.Before(today) {
		return httpx.FieldErrors{"at": "invalid"}
	}
	if undo.By != 1 && undo.By != 2 {
		return httpx.FieldErrors{"by": "invalid"}
	}
	if undo.AgreedAt != nil && undo.AgreedAt.After(now) {
		return httpx.FieldErrors{"agreedAt": "invalid"}
	}
	if undo.Meal != nil && pick.MealValidator(*undo.Meal) != nil {
		return httpx.FieldErrors{"meal": "invalid"}
	}
	for _, r := range undo.Ratings {
		if !r.valid() {
			return httpx.FieldErrors{"ratings": "invalid"}
		}
	}
	tx, err := client.Tx(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	target, err := tx.Place.Query().Where(place.ID(undo.PlaceID), place.RemovedAtIsNil()).ForUpdate().Only(ctx)
	if ent.IsNotFound(err) {
		return httpx.ErrNotFound
	}
	if err != nil {
		return err
	}
	again, err := tx.Pick.Query().Where(pick.PlaceID(undo.PlaceID), pick.PickedAt(undo.At)).Exist(ctx)
	if err != nil || again {
		return err
	}
	outcome := pick.OutcomeKept
	if undo.Marked && target.Status == place.StatusWantToTry {
		outcome = pick.OutcomeMarked
		if err := tx.Place.UpdateOne(target).SetStatus(place.StatusBeenThere).Exec(ctx); err != nil {
			return err
		}
	}
	restored, err := tx.Pick.Create().
		SetPlaceID(undo.PlaceID).
		SetPickedBy(undo.By).
		SetPickedAt(undo.At).
		SetNillableAgreedAt(undo.AgreedAt).
		SetNillableMeal(undo.Meal).
		SetOutcome(outcome).
		Save(ctx)
	if err != nil {
		return err
	}
	if err := giveBackRatings(ctx, tx, restored, undo.Ratings, now); err != nil {
		return err
	}
	return tx.Commit()
}

func (r UndoRating) valid() bool {
	known := func(v string) bool { return rating.ValueValidator(rating.Value(v)) == nil }
	return (r.By == 1 || r.By == 2) && known(r.Value) && (r.Replaced == nil || known(*r.Replaced))
}

func takeBackRatings(ctx context.Context, tx *ent.Tx, pickID uuid.UUID) ([]UndoRating, error) {
	rows, err := tx.Rating.Query().Where(rating.PickID(pickID)).ForUpdate().All(ctx)
	if err != nil {
		return nil, err
	}
	removed := make([]UndoRating, 0, len(rows))
	for _, r := range rows {
		u := UndoRating{By: r.PartnerID, Value: string(r.Value)}
		if r.Replaced == nil {
			err = tx.Rating.DeleteOne(r).Exec(ctx)
		} else {
			old := string(*r.Replaced)
			u.Replaced = &old
			err = tx.Rating.UpdateOne(r).SetValue(rating.Value(old)).ClearPickID().ClearReplaced().Exec(ctx)
		}
		if err != nil {
			return nil, err
		}
		removed = append(removed, u)
	}
	return removed, nil
}

func giveBackRatings(ctx context.Context, tx *ent.Tx, restored *ent.Pick, ratings []UndoRating, now time.Time) error {
	for _, r := range ratings {
		_, err := tx.Rating.Delete().Where(rating.PlaceID(restored.PlaceID), rating.PartnerID(r.By)).Exec(ctx)
		if err != nil {
			return err
		}
		c := tx.Rating.Create().
			SetPlaceID(restored.PlaceID).
			SetPartnerID(r.By).
			SetValue(rating.Value(r.Value)).
			SetRatedAt(now).
			SetPickID(restored.ID)
		if r.Replaced != nil {
			c.SetReplaced(rating.Replaced(*r.Replaced))
		}
		if err := c.Exec(ctx); err != nil {
			return err
		}
	}
	return nil
}
