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

const RecentWindow = 28 * 24 * time.Hour

type SuggestInput struct {
	Filter  places.Filter
	Exclude []uuid.UUID
	Meal    pick.Meal
	Craving string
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
	if in.Craving != "" {
		if pool, remaining, err = onlyCraved(ctx, client, in.Craving, pool, remaining); err != nil {
			return SuggestResult{}, err
		}
	}
	result := SuggestResult{PoolSize: len(pool), Remaining: len(remaining)}
	if len(remaining) == 0 {
		return result, nil
	}

	cands, err := readCandidates(ctx, client, remaining, in.Meal, now)
	if err != nil {
		return SuggestResult{}, err
	}
	if len(in.Filter.TagKeys) == 0 && in.Craving == "" {
		cands = toEatAt(cands)
	}
	id, _ := Choose(cands, r)
	result.Place, err = places.Get(ctx, client, id.String(), now)
	if err != nil {
		return SuggestResult{}, err
	}
	return result, nil
}

func readCandidates(ctx context.Context, client *ent.Client, eligible []places.Eligible, meal pick.Meal, now time.Time) ([]Candidate, error) {
	ids := make([]uuid.UUID, 0, len(eligible))
	for _, e := range eligible {
		ids = append(ids, e.ID)
	}
	lastPicks, err := places.LastMeals(ctx, client, ids)
	if err != nil {
		return nil, err
	}
	tastes, err := places.Tastes(ctx, client, ids)
	if err != nil {
		return nil, err
	}
	turnedDown, err := places.DaysTurnedDown(ctx, client, ids, now)
	if err != nil {
		return nil, err
	}
	leans, err := taste.Leans(ctx, client, now)
	if err != nil {
		return nil, err
	}
	food, err := readFood(ctx, client, ids)
	if err != nil {
		return nil, err
	}
	eaten, err := readEatenKinds(ctx, client, now)
	if err != nil {
		return nil, err
	}
	cands := make([]Candidate, 0, len(eligible))
	for _, e := range eligible {
		c := Candidate{ID: e.ID, Taste: tastes[e.ID], DaysTurnedDown: turnedDown[e.ID], Lean: leans[e.ID]}
		last, picked := lastPicks[e.ID]
		var lastPick *time.Time
		if picked {
			lastPick = &last
			c.Recent = last.After(now.Add(-RecentWindow))
		}
		c.LongUnpicked = places.LongUnpicked(e.Status, lastPick, e.CreatedAt, now) != nil
		c.SameAsLast, c.SameAsBefore = eaten.sharedWith(food[e.ID])
		c.SuitsMeal = suits(food[e.ID], meal)
		c.Treat = food[e.ID].Treat
		cands = append(cands, c)
	}
	return cands, nil
}

type Pick struct {
	ID       uuid.UUID     `json:"id"`
	Place    *places.Place `json:"place"`
	By       auth.Partner  `json:"by"`
	At       time.Time     `json:"at"`
	AgreedAt *time.Time    `json:"agreedAt"`
	Meal     *pick.Meal    `json:"meal"`
}

func Lock(ctx context.Context, client *ent.Client, partner auth.Partner, rawPlaceID string, now time.Time, passed ...uuid.UUID) (*Pick, error) {
	tx, err := client.Tx(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

	created, err := LockIn(ctx, tx, partner, rawPlaceID, nil, now)
	if err != nil {
		return nil, err
	}
	if err := RecordPassed(ctx, tx, partner, passed, created.PlaceID, now); err != nil {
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

func LockIn(ctx context.Context, tx *ent.Tx, partner auth.Partner, rawPlaceID string, meal *pick.Meal, now time.Time) (*ent.Pick, error) {
	target, err := Lockable(ctx, tx, rawPlaceID)
	if err != nil {
		return nil, err
	}
	return tx.Pick.Create().
		SetPlaceID(target.ID).
		SetPickedBy(partner.ID).
		SetPickedAt(now).
		SetNillableMeal(meal).
		Save(ctx)
}

func RecordPassed(ctx context.Context, tx *ent.Tx, partner auth.Partner, passed []uuid.UUID, chosen uuid.UUID, now time.Time) error {
	passed = slices.DeleteFunc(slices.Clone(passed), func(id uuid.UUID) bool { return id == chosen })
	return places.RecordTurnDowns(ctx, tx.Client(), partner.ID, passed, now)
}

func Lockable(ctx context.Context, tx *ent.Tx, rawPlaceID string) (*ent.Place, error) {
	placeID, err := uuid.Parse(rawPlaceID)
	if err != nil {
		return nil, httpx.FieldErrors{"placeId": "invalid"}
	}
	target, err := tx.Place.Query().
		Where(place.ID(placeID), place.KindEQ(place.KindFood), place.RemovedAtIsNil()).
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
	return target, nil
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
	out := &Pick{
		ID:    row.ID,
		Place: p,
		By:    auth.Partner{ID: picker.ID, DisplayName: picker.DisplayName},
		At:    row.PickedAt.UTC(),
		Meal:  row.Meal,
	}
	if row.AgreedAt != nil {
		agreed := row.AgreedAt.UTC()
		out.AgreedAt = &agreed
	}
	return out, nil
}
