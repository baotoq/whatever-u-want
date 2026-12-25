package places

import (
	"context"
	"time"

	"entgo.io/ent/dialect/sql"
	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/predicate"
	"github.com/google/uuid"
)

const LongUnpickedDays = 60

var Vietnam = time.FixedZone("ICT", 7*60*60)

type Gap struct {
	Days        int  `json:"days"`
	NeverPicked bool `json:"neverPicked"`
}

func DaysSince(ref, now time.Time) int {
	return int(vietnamDate(now).Sub(vietnamDate(ref)).Hours() / 24)
}

func vietnamDate(t time.Time) time.Time {
	local := t.In(Vietnam)
	return time.Date(local.Year(), local.Month(), local.Day(), 0, 0, 0, 0, time.UTC)
}

func LongUnpicked(status place.Status, lastPick *time.Time, createdAt, now time.Time) *Gap {
	if status != place.StatusBeenThere {
		return nil
	}
	gap := Gap{NeverPicked: lastPick == nil}
	if lastPick != nil {
		gap.Days = DaysSince(*lastPick, now)
	} else {
		gap.Days = DaysSince(createdAt, now)
	}
	if gap.Days <= LongUnpickedDays {
		return nil
	}
	return &gap
}

func LastMeals(ctx context.Context, client *ent.Client, ids []uuid.UUID) (map[uuid.UUID]time.Time, error) {
	return lastPicks(ctx, client, ids, notReplaced)
}

// Lock-ins from before "Đã đi" marked itself are all skipped, also the last ones of their day.
func notReplaced(s *sql.Selector) {
	at := s.C(pick.FieldPickedAt)
	s.Where(sql.Not(sql.And(
		sql.EQ(s.C(pick.FieldOutcome), pick.OutcomeSkipped),
		sql.ExprP(`EXISTS (SELECT 1 FROM picks later WHERE later.picked_at > `+at+`
			AND (later.picked_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = (`+at+` AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)`),
	)))
}

func lastPicks(ctx context.Context, client *ent.Client, ids []uuid.UUID, only ...predicate.Pick) (map[uuid.UUID]time.Time, error) {
	last := make(map[uuid.UUID]time.Time, len(ids))
	if len(ids) == 0 {
		return last, nil
	}
	var rows []struct {
		PlaceID uuid.UUID `json:"place_id"`
		Max     time.Time `json:"max"`
	}
	err := client.Pick.Query().
		Where(pick.PlaceIDIn(ids...)).
		Where(only...).
		GroupBy(pick.FieldPlaceID).
		Aggregate(ent.Max(pick.FieldPickedAt)).
		Scan(ctx, &rows)
	if err != nil {
		return nil, err
	}
	for _, row := range rows {
		last[row.PlaceID] = row.Max
	}
	return last, nil
}
