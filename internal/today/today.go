package today

import (
	"context"
	"database/sql"
	"errors"
	"math/rand/v2"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/dailysuggestion"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/schema"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/picker"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/google/uuid"
)

const keepDays = 7

type TurnedDown struct {
	Name string       `json:"name"`
	By   auth.Partner `json:"by"`
}

type State struct {
	Day        string        `json:"day"`
	Pick       *picker.Pick  `json:"pick"`
	Suggestion *places.Place `json:"suggestion"`
	TurnedDown *TurnedDown   `json:"turnedDown"`
	Exhausted  bool          `json:"exhausted"`
	Yesterday  *Yesterday    `json:"yesterday"`
}

type change func(tx *ent.Tx, row *ent.DailySuggestion, pick *picker.Pick) error

func Read(ctx context.Context, client *ent.Client, now time.Time) (State, error) {
	return withDay(ctx, client, now, nil)
}

func Lock(ctx context.Context, client *ent.Client, partner auth.Partner, rawPlaceID string, now time.Time) (State, error) {
	return withDay(ctx, client, now, func(tx *ent.Tx, _ *ent.DailySuggestion, pick *picker.Pick) error {
		if pick != nil {
			return nil
		}
		_, err := picker.LockIn(ctx, tx, partner, rawPlaceID, now)
		return err
	})
}

func Change(ctx context.Context, client *ent.Client, partner auth.Partner, rawPlaceID string, now time.Time) (State, error) {
	return withDay(ctx, client, now, func(tx *ent.Tx, row *ent.DailySuggestion, pick *picker.Pick) error {
		if pick != nil || row.PlaceID == nil || row.PlaceID.String() != rawPlaceID {
			return nil
		}
		p, err := tx.Place.Get(ctx, *row.PlaceID)
		if err != nil {
			return err
		}
		turnedDown := append(row.TurnedDown, schema.TurnedDown{PlaceID: p.ID, Name: p.Name, By: partner.ID})
		if err := places.RecordTurnDowns(ctx, tx.Client(), partner.ID, []uuid.UUID{p.ID}, now); err != nil {
			return err
		}
		return tx.DailySuggestion.UpdateOne(row).ClearPlaceID().SetTurnedDown(turnedDown).Exec(ctx)
	})
}

func Restart(ctx context.Context, client *ent.Client, now time.Time) (State, error) {
	return withDay(ctx, client, now, func(tx *ent.Tx, row *ent.DailySuggestion, _ *picker.Pick) error {
		if row.PlaceID != nil {
			return nil
		}
		if err := places.ForgetTurnDownsOn(ctx, tx.Client(), row.ID); err != nil {
			return err
		}
		return tx.DailySuggestion.UpdateOne(row).SetTurnedDown([]schema.TurnedDown{}).Exec(ctx)
	})
}

func withDay(ctx context.Context, client *ent.Client, now time.Time, act change) (State, error) {
	tx, err := client.Tx(ctx)
	if err != nil {
		return State{}, err
	}
	defer func() { _ = tx.Rollback() }()

	state := State{Day: dayOf(now)}
	row, err := lockDay(ctx, tx, state.Day, now)
	if err != nil {
		return State{}, err
	}
	if state.Pick, err = picker.Today(ctx, tx.Client(), now); err != nil {
		return State{}, err
	}
	if act != nil {
		if err := act(tx, row, state.Pick); err != nil {
			return State{}, err
		}
		if row, err = tx.DailySuggestion.Get(ctx, state.Day); err != nil {
			return State{}, err
		}
		if state.Pick, err = picker.Today(ctx, tx.Client(), now); err != nil {
			return State{}, err
		}
	}
	if state.Pick == nil {
		if err := suggest(ctx, tx, row, &state, now); err != nil {
			return State{}, err
		}
	}
	if state.Yesterday, err = readYesterday(ctx, tx.Client(), now); err != nil {
		return State{}, err
	}
	return state, tx.Commit()
}

func lockDay(ctx context.Context, tx *ent.Tx, day string, now time.Time) (*ent.DailySuggestion, error) {
	err := tx.DailySuggestion.Create().
		SetID(day).
		OnConflictColumns(dailysuggestion.FieldID).
		DoNothing().
		Exec(ctx)
	switch {
	case errors.Is(err, sql.ErrNoRows):
	case err != nil:
		return nil, err
	default:
		old := dayOf(now.AddDate(0, 0, -keepDays))
		if _, err := tx.DailySuggestion.Delete().Where(dailysuggestion.IDLT(old)).Exec(ctx); err != nil {
			return nil, err
		}
		if err := places.DropOldTurnDowns(ctx, tx.Client(), now); err != nil {
			return nil, err
		}
	}
	return tx.DailySuggestion.Query().Where(dailysuggestion.ID(day)).ForUpdate().Only(ctx)
}

func suggest(ctx context.Context, tx *ent.Tx, row *ent.DailySuggestion, state *State, now time.Time) error {
	if n := len(row.TurnedDown); n > 0 {
		last := row.TurnedDown[n-1]
		by, err := tx.Partner.Get(ctx, last.By)
		if err != nil {
			return err
		}
		state.TurnedDown = &TurnedDown{Name: last.Name, By: auth.Partner{ID: by.ID, DisplayName: by.DisplayName}}
	}

	if row.PlaceID != nil {
		eligible, err := tx.Place.Query().
			Where(place.ID(*row.PlaceID), place.RemovedAtIsNil(), place.StatusNEQ(place.StatusBlacklisted)).
			Exist(ctx)
		if err != nil {
			return err
		}
		if eligible {
			state.Suggestion, err = places.Get(ctx, tx.Client(), row.PlaceID.String(), now)
			return err
		}
	}

	exclude := make([]uuid.UUID, 0, len(row.TurnedDown))
	for _, t := range row.TurnedDown {
		exclude = append(exclude, t.PlaceID)
	}
	rng := rand.New(rand.NewPCG(rand.Uint64(), rand.Uint64()))
	res, err := picker.Suggest(ctx, tx.Client(), picker.SuggestInput{Exclude: exclude}, rng, now)
	if err != nil {
		return err
	}
	state.Suggestion = res.Place
	state.Exhausted = res.Place == nil && res.PoolSize > 0

	u := tx.DailySuggestion.UpdateOne(row)
	if res.Place != nil {
		u.SetPlaceID(res.Place.ID)
	} else {
		u.ClearPlaceID()
	}
	return u.Exec(ctx)
}

func dayOf(t time.Time) string {
	return t.In(places.Vietnam).Format(time.DateOnly)
}

func startOfDay(t time.Time) time.Time {
	local := t.In(places.Vietnam)
	return time.Date(local.Year(), local.Month(), local.Day(), 0, 0, 0, 0, places.Vietnam)
}
