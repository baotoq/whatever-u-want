package picker

import (
	"context"
	"math/rand/v2"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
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
	pool, remaining, err := places.EligibleIDs(ctx, client, in.Filter, in.Exclude)
	if err != nil {
		return SuggestResult{}, err
	}
	result := SuggestResult{PoolSize: len(pool), Remaining: len(remaining)}
	if len(remaining) == 0 {
		return result, nil
	}

	recent, err := recentPlaceIDs(ctx, client, remaining, now)
	if err != nil {
		return SuggestResult{}, err
	}
	cands := make([]Candidate, 0, len(remaining))
	for _, id := range remaining {
		_, isRecent := recent[id]
		cands = append(cands, Candidate{ID: id, Recent: isRecent})
	}
	id, _ := Choose(cands, r)
	result.Place, err = places.Get(ctx, client, id.String(), now)
	if err != nil {
		return SuggestResult{}, err
	}
	return result, nil
}

func recentPlaceIDs(ctx context.Context, client *ent.Client, ids []uuid.UUID, now time.Time) (map[uuid.UUID]struct{}, error) {
	var rows []struct {
		PlaceID uuid.UUID `json:"place_id"`
	}
	err := client.Pick.Query().
		Where(pick.PlaceIDIn(ids...), pick.PickedAtGT(now.Add(-RecentWindow))).
		Unique(true).
		Select(pick.FieldPlaceID).
		Scan(ctx, &rows)
	if err != nil {
		return nil, err
	}
	recent := make(map[uuid.UUID]struct{}, len(rows))
	for _, row := range rows {
		recent[row.PlaceID] = struct{}{}
	}
	return recent, nil
}

var vietnam = time.FixedZone("ICT", 7*60*60)

type Pick struct {
	ID    uuid.UUID     `json:"id"`
	Place *places.Place `json:"place"`
	By    auth.Partner  `json:"by"`
	At    time.Time     `json:"at"`
}

func Lock(ctx context.Context, client *ent.Client, partner auth.Partner, rawPlaceID string, now time.Time) (*Pick, error) {
	placeID, err := uuid.Parse(rawPlaceID)
	if err != nil {
		return nil, httpx.FieldErrors{"placeId": "invalid"}
	}

	tx, err := client.Tx(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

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
	created, err := tx.Pick.Create().
		SetPlaceID(placeID).
		SetPickedBy(partner.ID).
		SetPickedAt(now).
		Save(ctx)
	if err != nil {
		return nil, err
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}

	p, err := places.Get(ctx, client, placeID.String(), now)
	if err != nil {
		return nil, err
	}
	return &Pick{ID: created.ID, Place: p, By: partner, At: created.PickedAt.UTC()}, nil
}

func Today(ctx context.Context, client *ent.Client, now time.Time) (*Pick, error) {
	local := now.In(vietnam)
	start := time.Date(local.Year(), local.Month(), local.Day(), 0, 0, 0, 0, vietnam)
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
