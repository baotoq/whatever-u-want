package today

import (
	"context"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/predicate"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

type Yesterday struct {
	PickID    uuid.UUID `json:"pickId"`
	PlaceName string    `json:"placeName"`
	HasPhoto  bool      `json:"hasPhoto"`
}

type Undo struct {
	PlaceID uuid.UUID `json:"placeId"`
	At      time.Time `json:"at"`
	By      int       `json:"by"`
	Marked  bool      `json:"marked"`
}

func finalOfYesterday(now time.Time) []predicate.Pick {
	today := startOfDay(now)
	return []predicate.Pick{
		pick.PickedAtGTE(today.AddDate(0, 0, -1)),
		pick.PickedAtLT(today),
		pick.OutcomeIn(pick.OutcomeMarked, pick.OutcomeKept),
	}
}

func readYesterday(ctx context.Context, client *ent.Client, now time.Time) (*Yesterday, error) {
	row, err := client.Pick.Query().
		Where(finalOfYesterday(now)...).
		Where(pick.HasPlaceWith(place.RemovedAtIsNil())).
		Order(ent.Desc(pick.FieldPickedAt)).
		WithPlace().
		First(ctx)
	if ent.IsNotFound(err) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	hasPhoto, err := row.QueryPhoto().Exist(ctx)
	if err != nil {
		return nil, err
	}
	return &Yesterday{PickID: row.ID, PlaceName: row.Edges.Place.Name, HasPhoto: hasPhoto}, nil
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

	row, err := tx.Pick.Query().Where(finalOfYesterday(now)...).Where(pick.ID(id)).ForUpdate().Only(ctx)
	if ent.IsNotFound(err) {
		return Undo{}, httpx.ErrNotFound
	}
	if err != nil {
		return Undo{}, err
	}
	if err := tx.Pick.DeleteOne(row).Exec(ctx); err != nil {
		return Undo{}, err
	}
	undo := Undo{PlaceID: row.PlaceID, At: row.PickedAt.UTC(), By: row.PickedBy}
	if row.Outcome == pick.OutcomeMarked {
		n, err := tx.Place.Update().
			Where(
				place.ID(row.PlaceID),
				place.StatusEQ(place.StatusBeenThere),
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
	if undo.At.Before(today.AddDate(0, 0, -1)) || !undo.At.Before(today) {
		return httpx.FieldErrors{"at": "invalid"}
	}
	if undo.By != 1 && undo.By != 2 {
		return httpx.FieldErrors{"by": "invalid"}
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
	err = tx.Pick.Create().
		SetPlaceID(undo.PlaceID).
		SetPickedBy(undo.By).
		SetPickedAt(undo.At).
		SetOutcome(outcome).
		Exec(ctx)
	if err != nil {
		return err
	}
	return tx.Commit()
}
