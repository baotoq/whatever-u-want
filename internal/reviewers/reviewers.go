package reviewers

import (
	"context"
	"errors"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/reviewer"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/quota"
	"github.com/baotoq/whatever-u-want/internal/tiktoklink"
	"github.com/google/uuid"
)

const Max = 30

type Reviewer struct {
	ID      uuid.UUID `json:"id"`
	Handle  string    `json:"handle"`
	AddedBy string    `json:"addedBy"`
}

type List struct {
	Items    []Reviewer `json:"items"`
	ThisWeek *uuid.UUID `json:"thisWeek"`
}

// Read lists the reviewers and settles whose week it is: the same one for both partners
// until Monday, then the one not shown for the longest time.
func Read(ctx context.Context, client *ent.Client, now time.Time) (List, error) {
	tx, err := client.Tx(ctx)
	if err != nil {
		return List{}, err
	}
	defer func() { _ = tx.Rollback() }()

	// Locked in one order, so that two phones opening at once agree.
	rows, err := tx.Reviewer.Query().Order(ent.Asc(reviewer.FieldID)).ForUpdate().All(ctx)
	if err != nil {
		return List{}, err
	}
	out := List{Items: []Reviewer{}}
	names, err := partnerNames(ctx, tx)
	if err != nil {
		return List{}, err
	}
	for _, r := range rows {
		out.Items = append(out.Items, Reviewer{ID: r.ID, Handle: r.Handle, AddedBy: names[r.AddedBy]})
	}
	if len(rows) == 0 {
		return out, nil
	}

	week := weekOf(now)
	next := rows[0]
	for _, r := range rows {
		if r.ShownWeek == week {
			out.ThisWeek = &r.ID
			return out, nil
		}
		if r.ShownWeek < next.ShownWeek {
			next = r
		}
	}
	if err := tx.Reviewer.UpdateOneID(next.ID).SetShownWeek(week).Exec(ctx); err != nil {
		return List{}, err
	}
	out.ThisWeek = &next.ID
	return out, tx.Commit()
}

func Add(ctx context.Context, client *ent.Client, resolver tiktoklink.LinkResolver, partnerID int, text string, now time.Time) error {
	handle, err := tiktoklink.Handle(ctx, resolver, text, func() error { return quota.Charge(ctx, client, partnerID, now) })
	switch {
	case errors.Is(err, tiktoklink.ErrNotAProfile):
		return httpx.FieldErrors{"text": "not_a_profile"}
	case errors.Is(err, tiktoklink.ErrUnreachable):
		return httpx.FieldErrors{"text": "unreachable"}
	case err != nil:
		return err
	}

	known, err := client.Reviewer.Query().Where(reviewer.Handle(handle)).Exist(ctx)
	if err != nil {
		return err
	}
	if known {
		return httpx.FieldErrors{"text": "exists"}
	}
	count, err := client.Reviewer.Query().Count(ctx)
	if err != nil {
		return err
	}
	if count >= Max {
		return httpx.FieldErrors{"text": "too_many"}
	}
	err = client.Reviewer.Create().SetHandle(handle).SetAddedBy(partnerID).SetAddedAt(now).Exec(ctx)
	if ent.IsConstraintError(err) {
		return httpx.FieldErrors{"text": "exists"}
	}
	return err
}

func Remove(ctx context.Context, client *ent.Client, rawID string) error {
	id, err := uuid.Parse(rawID)
	if err != nil {
		return httpx.ErrNotFound
	}
	err = client.Reviewer.DeleteOneID(id).Exec(ctx)
	if ent.IsNotFound(err) {
		return httpx.ErrNotFound
	}
	return err
}

func partnerNames(ctx context.Context, tx *ent.Tx) (map[int]string, error) {
	partners, err := tx.Partner.Query().All(ctx)
	if err != nil {
		return nil, err
	}
	names := make(map[int]string, len(partners))
	for _, p := range partners {
		names[p.ID] = p.DisplayName
	}
	return names, nil
}

// weekOf is the Monday of the week in Vietnam, which also sorts by time.
func weekOf(now time.Time) string {
	local := now.In(places.Vietnam)
	return local.AddDate(0, 0, -(int(local.Weekday())+6)%7).Format(time.DateOnly)
}
