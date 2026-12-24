package places

import (
	"context"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/turndown"
	"github.com/google/uuid"
)

const (
	OftenTurnedDown     = 2
	VeryOftenTurnedDown = 4
	turnDownWindow      = 180 * 24 * time.Hour
)

func RecordTurnDowns(ctx context.Context, client *ent.Client, partnerID int, ids []uuid.UUID, now time.Time) error {
	if len(ids) == 0 {
		return nil
	}
	known, err := client.Place.Query().Where(place.IDIn(ids...)).IDs(ctx)
	if err != nil || len(known) == 0 {
		return err
	}
	rows := make([]*ent.TurnDownCreate, 0, len(known))
	for _, id := range known {
		rows = append(rows, client.TurnDown.Create().
			SetPlaceID(id).
			SetPartnerID(partnerID).
			SetDay(vietnamDate(now).Format(time.DateOnly)).
			SetTurnedDownAt(now))
	}
	return client.TurnDown.CreateBulk(rows...).
		OnConflictColumns(turndown.FieldPlaceID, turndown.FieldDay).
		DoNothing().
		Exec(ctx)
}

func DaysTurnedDown(ctx context.Context, client *ent.Client, ids []uuid.UUID, now time.Time) (map[uuid.UUID]int, error) {
	days := map[uuid.UUID]int{}
	rows, err := client.TurnDown.Query().
		Where(turndown.PlaceIDIn(ids...), turndown.TurnedDownAtGT(now.Add(-turnDownWindow))).
		All(ctx)
	if err != nil || len(rows) == 0 {
		return days, err
	}
	lastPicks, err := LastPicks(ctx, client, ids)
	if err != nil {
		return nil, err
	}
	for _, r := range rows {
		if last, picked := lastPicks[r.PlaceID]; !picked || r.TurnedDownAt.After(last) {
			days[r.PlaceID]++
		}
	}
	return days, nil
}

func ForgetTurnDowns(ctx context.Context, client *ent.Client, rawID string, now time.Time) (*Place, error) {
	return mutate(ctx, client, rawID, now, func(tx *ent.Tx, cur *ent.Place) error {
		_, err := tx.TurnDown.Delete().Where(turndown.PlaceID(cur.ID)).Exec(ctx)
		return err
	})
}

func ForgetTurnDownsSince(ctx context.Context, client *ent.Client, ids []uuid.UUID, day string) error {
	_, err := client.TurnDown.Delete().Where(turndown.PlaceIDIn(ids...), turndown.DayGTE(day)).Exec(ctx)
	return err
}

func DropOldTurnDowns(ctx context.Context, client *ent.Client, now time.Time) error {
	_, err := client.TurnDown.Delete().Where(turndown.TurnedDownAtLTE(now.Add(-turnDownWindow))).Exec(ctx)
	return err
}
