package quota

import (
	"context"
	"database/sql"
	"errors"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/lookupquota"
)

const (
	PerWindow = 30
	Window    = time.Hour
)

type ExceededError struct {
	RetryAt time.Time
}

func (ExceededError) Error() string { return "lookup quota exceeded" }

func Charge(ctx context.Context, client *ent.Client, partnerID int, now time.Time) error {
	tx, err := client.Tx(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	err = tx.LookupQuota.Create().
		SetID(partnerID).
		SetWindowStartedAt(now).
		SetCount(0).
		OnConflictColumns(lookupquota.FieldID).
		DoNothing().
		Exec(ctx)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return err
	}
	q, err := tx.LookupQuota.Query().Where(lookupquota.ID(partnerID)).ForUpdate().Only(ctx)
	if err != nil {
		return err
	}
	upd := tx.LookupQuota.UpdateOneID(partnerID)
	switch {
	case !now.Before(q.WindowStartedAt.Add(Window)):
		upd.SetWindowStartedAt(now).SetCount(1)
	case q.Count >= PerWindow:
		return ExceededError{RetryAt: q.WindowStartedAt.Add(Window).UTC()}
	default:
		upd.SetCount(q.Count + 1)
	}
	if err := upd.Exec(ctx); err != nil {
		return err
	}
	return tx.Commit()
}
