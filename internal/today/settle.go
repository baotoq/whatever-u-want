package today

import (
	"context"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
)

const keepLockedDates = `
WITH due AS (
	SELECT id, place_id, locked_by, locked_at, day, meal FROM date_plans
	WHERE locked_at IS NOT NULL AND day <= $1
	FOR UPDATE
), kept AS (
	INSERT INTO picks (id, place_id, picked_by, picked_at, outcome, meal, agreed_at)
	SELECT gen_random_uuid(), pl.id, due.locked_by, due.day::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh', 'pending', due.meal, due.locked_at
	FROM due
	JOIN places pl ON pl.id = due.place_id AND pl.removed_at IS NULL AND pl.status <> 'blacklisted'
)
UPDATE date_plans SET locked_by = NULL, locked_at = NULL WHERE id IN (SELECT id FROM due)`

const settlePastPicks = `
WITH due AS (
	SELECT id FROM picks WHERE outcome = 'pending' AND picked_at < $1 FOR UPDATE
), final AS (
	SELECT DISTINCT ON ((p.picked_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date) p.id, p.place_id
	FROM picks p
	JOIN places pl ON pl.id = p.place_id AND pl.removed_at IS NULL
	WHERE p.picked_at < $1
		AND (p.picked_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date IN (
			SELECT (d.picked_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date FROM picks d JOIN due ON due.id = d.id
		)
	ORDER BY (p.picked_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, p.picked_at DESC, p.id DESC
), changed AS (
	UPDATE places SET status = 'been_there'
	WHERE status = 'want_to_try' AND id IN (SELECT final.place_id FROM final JOIN due ON due.id = final.id)
	RETURNING id
)
UPDATE picks SET outcome = CASE
	WHEN NOT EXISTS (SELECT 1 FROM final WHERE final.id = picks.id) THEN 'skipped'
	WHEN EXISTS (SELECT 1 FROM changed WHERE changed.id = picks.place_id) THEN 'marked'
	ELSE 'kept'
END
WHERE id IN (SELECT id FROM due)`

func Settle(ctx context.Context, client *ent.Client, now time.Time) error {
	if _, err := client.ExecContext(ctx, keepLockedDates, dayOf(now)); err != nil {
		return err
	}
	_, err := client.ExecContext(ctx, settlePastPicks, startOfDay(now))
	return err
}
