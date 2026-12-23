package picker

import (
	"context"
	"math/rand/v2"
	"slices"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/taste"
	"github.com/google/uuid"
)

const RecentWindow = 7 * 24 * time.Hour

type SuggestInput struct {
	Filter  places.Filter
	Exclude []uuid.UUID
}

type SuggestResult struct {
	Place     *places.Place `json:"place"`
	PoolSize  int           `json:"poolSize"`
	Remaining int           `json:"remaining"`
}

func Suggest(ctx context.Context, client *ent.Client, in SuggestInput, r *rand.Rand, now time.Time) (SuggestResult, error) {
	pool, remaining, err := places.EligiblePlaces(ctx, client, in.Filter, in.Exclude)
	if err != nil {
		return SuggestResult{}, err
	}
	result := SuggestResult{PoolSize: len(pool), Remaining: len(remaining)}
	if len(remaining) == 0 {
		return result, nil
	}

	ids := make([]uuid.UUID, 0, len(remaining))
	for _, e := range remaining {
		ids = append(ids, e.ID)
	}
	lastPicks, err := places.LastPicks(ctx, client, ids)
	if err != nil {
		return SuggestResult{}, err
	}
	tastes, err := places.Tastes(ctx, client, ids)
	if err != nil {
		return SuggestResult{}, err
	}
	turnedDown, err := places.DaysTurnedDown(ctx, client, ids, now)
	if err != nil {
		return SuggestResult{}, err
	}
	leans, err := taste.Leans(ctx, client, now)
	if err != nil {
		return SuggestResult{}, err
	}
	cands := make([]Candidate, 0, len(remaining))
	for _, e := range remaining {
		c := Candidate{ID: e.ID, Taste: tastes[e.ID], DaysTurnedDown: turnedDown[e.ID], Lean: leans[e.ID]}
		last, picked := lastPicks[e.ID]
		var lastPick *time.Time
		if picked {
			lastPick = &last
			c.Recent = last.After(now.Add(-RecentWindow))
		}
		c.LongUnpicked = places.LongUnpicked(e.Status, lastPick, e.CreatedAt, now) != nil
		cands = append(cands, c)
	}
	id, _ := Choose(cands, r)
	result.Place, err = places.Get(ctx, client, id.String(), now)
	if err != nil {
		return SuggestResult{}, err
	}
	return result, nil
}

type Pick struct {
	ID    uuid.UUID     `json:"id"`
	Place *places.Place `json:"place"`
	By    auth.Partner  `json:"by"`
	At    time.Time     `json:"at"`
}

func Lock(ctx context.Context, client *ent.Client, partner auth.Partner, rawPlaceID string, now time.Time, passed ...uuid.UUID) (*Pick, error) {
	tx, err := client.Tx(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

	created, err := LockIn(ctx, tx, partner, rawPlaceID, now)
	if err != nil {
		return nil, err
	}
	passed = slices.DeleteFunc(passed, func(id uuid.UUID) bool { return id == created.PlaceID })
	if err := places.RecordTurnDowns(ctx, tx.Client(), partner.ID, passed, now); err != nil {
		return nil, err
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}

	p, err := places.Get(ctx, client, created.PlaceID.String(), now)
	if err != nil {
		return nil, err
	}
	return &Pick{ID: created.ID, Place: p, By: partner, At: created.PickedAt.UTC()}, nil
}

func LockIn(ctx context.Context, tx *ent.Tx, partner auth.Partner, rawPlaceID string, now time.Time) (*ent.Pick, error) {
	placeID, err := uuid.Parse(rawPlaceID)
	if err != nil {
		return nil, httpx.FieldErrors{"placeId": "invalid"}
	}
	target, err := tx.Place.Query().
		Where(place.ID(placeID), place.RemovedAtIsNil()).
		ForUpdate().
		Only(ctx)
	if ent.IsNotFound(err) {
		return nil, httpx.ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	if target.Status == place.StatusBlacklisted {
		return nil, httpx.ConflictError{Body: httpx.ErrorBody{Error: "conflict"}}
	}
	return tx.Pick.Create().
		SetPlaceID(placeID).
		SetPickedBy(partner.ID).
		SetPickedAt(now).
		Save(ctx)
}

func Today(ctx context.Context, client *ent.Client, now time.Time) (*Pick, error) {
	local := now.In(places.Vietnam)
	start := time.Date(local.Year(), local.Month(), local.Day(), 0, 0, 0, 0, places.Vietnam)
	row, err := client.Pick.Query().
		Where(
			pick.PickedAtGTE(start),
			pick.PickedAtLT(start.AddDate(0, 0, 1)),
			pick.HasPlaceWith(place.RemovedAtIsNil()),
		).
		Order(ent.Desc(pick.FieldPickedAt), ent.Desc(pick.FieldID)).
		WithPicker().
		First(ctx)
	if ent.IsNotFound(err) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	p, err := places.Get(ctx, client, row.PlaceID.String(), now)
	if err != nil {
		return nil, err
	}
	picker := row.Edges.Picker
	return &Pick{
		ID:    row.ID,
		Place: p,
		By:    auth.Partner{ID: picker.ID, DisplayName: picker.DisplayName},
		At:    row.PickedAt.UTC(),
	}, nil
}
