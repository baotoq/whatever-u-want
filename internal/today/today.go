package today

import (
	"context"
	"math/rand/v2"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/dateplan"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/schema"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/photos"
	"github.com/baotoq/whatever-u-want/internal/picker"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

type TurnedDown struct {
	Name string       `json:"name"`
	By   auth.Partner `json:"by"`
}

type Plan struct {
	Day      *string       `json:"day"`
	Meal     dateplan.Meal `json:"meal"`
	LockedBy *auth.Partner `json:"lockedBy"`
	LockedAt *time.Time    `json:"lockedAt"`
}

type State struct {
	Day        string        `json:"day"`
	Pick       *picker.Pick  `json:"pick"`
	PickPhoto  *photos.Photo `json:"pickPhoto"`
	Backups    []CloseBy     `json:"backups"`
	Stop       *CloseBy      `json:"stop"`
	Suggestion *places.Place `json:"suggestion"`
	Plan       Plan          `json:"plan"`
	TurnedDown *TurnedDown   `json:"turnedDown"`
	Exhausted  bool          `json:"exhausted"`
	LastMeal   *LastMeal     `json:"lastMeal"`
}

type When struct {
	Day  string `json:"day"`
	Meal string `json:"meal"`
}

type change func(tx *ent.Tx, row *ent.DatePlan, meal *picker.Pick) error

func Read(ctx context.Context, client *ent.Client, now time.Time) (State, error) {
	return withPlan(ctx, client, now, nil)
}

func Lock(ctx context.Context, client *ent.Client, partner auth.Partner, rawPlaceID string, when When, now time.Time) (State, error) {
	if err := when.check(now); err != nil {
		return State{}, err
	}
	return withPlan(ctx, client, now, func(tx *ent.Tx, row *ent.DatePlan, meal *picker.Pick) error {
		if row.LockedAt != nil || !shows(row, rawPlaceID) {
			return nil
		}
		when := when.or(row, now)
		if meal != nil && when.Day == dayOf(now) {
			return nil
		}
		return lockIn(ctx, tx, row, partner, rawPlaceID, when, now)
	})
}

func Choose(ctx context.Context, client *ent.Client, partner auth.Partner, rawPlaceID string, passed []uuid.UUID, now time.Time) (State, error) {
	chosen, err := uuid.Parse(rawPlaceID)
	if err != nil {
		return State{}, httpx.FieldErrors{"placeId": "invalid"}
	}
	return withPlan(ctx, client, now, func(tx *ent.Tx, row *ent.DatePlan, _ *picker.Pick) error {
		if err := lockIn(ctx, tx, row, partner, rawPlaceID, When{}.or(row, now), now); err != nil {
			return err
		}
		return picker.RecordPassed(ctx, tx, partner, passed, chosen, now)
	})
}

func Change(ctx context.Context, client *ent.Client, partner auth.Partner, rawPlaceID string, now time.Time) (State, error) {
	return withPlan(ctx, client, now, func(tx *ent.Tx, row *ent.DatePlan, meal *picker.Pick) error {
		if meal != nil || !shows(row, rawPlaceID) {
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
		return tx.DatePlan.UpdateOne(row).ClearPlaceID().ClearLockedBy().ClearLockedAt().SetTurnedDown(turnedDown).Exec(ctx)
	})
}

func Restart(ctx context.Context, client *ent.Client, now time.Time) (State, error) {
	return withPlan(ctx, client, now, func(tx *ent.Tx, row *ent.DatePlan, _ *picker.Pick) error {
		if row.PlaceID != nil {
			return nil
		}
		if err := places.ForgetTurnDownsSince(ctx, tx.Client(), turnedDownIDs(row), row.StartedOn); err != nil {
			return err
		}
		return tx.DatePlan.UpdateOne(row).SetTurnedDown([]schema.TurnedDown{}).Exec(ctx)
	})
}

func Move(ctx context.Context, client *ent.Client, when When, now time.Time) (State, error) {
	if when.Day == "" || when.Meal == "" {
		return State{}, httpx.FieldErrors{"day": "required", "meal": "required"}
	}
	if err := when.check(now); err != nil {
		return State{}, err
	}
	return withPlan(ctx, client, now, func(tx *ent.Tx, row *ent.DatePlan, meal *picker.Pick) error {
		today := dayOf(now)
		if meal != nil && row.Day != nil && *row.Day == today {
			return nil
		}
		if row.LockedAt == nil || when.Day != today {
			return tx.DatePlan.UpdateOne(row).SetDay(when.Day).SetMeal(dateplan.Meal(when.Meal)).Exec(ctx)
		}
		locker, err := tx.Partner.Get(ctx, *row.LockedBy)
		if err != nil {
			return err
		}
		return lockIn(ctx, tx, row, auth.Partner{ID: locker.ID, DisplayName: locker.DisplayName}, row.PlaceID.String(), when, now)
	})
}

func Reopen(ctx context.Context, client *ent.Client, now time.Time) (State, error) {
	return withPlan(ctx, client, now, func(tx *ent.Tx, row *ent.DatePlan, _ *picker.Pick) error {
		return tx.DatePlan.UpdateOne(row).ClearLockedBy().ClearLockedAt().Exec(ctx)
	})
}

func withPlan(ctx context.Context, client *ent.Client, now time.Time, act change) (State, error) {
	tx, err := client.Tx(ctx)
	if err != nil {
		return State{}, err
	}
	defer func() { _ = tx.Rollback() }()

	state := State{Day: dayOf(now), Backups: []CloseBy{}}
	row, err := openPlan(ctx, tx, now)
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
		if row, err = tx.DatePlan.Get(ctx, planID); err != nil {
			return State{}, err
		}
		if state.Pick, err = picker.Today(ctx, tx.Client(), now); err != nil {
			return State{}, err
		}
	}
	if state.Pick != nil {
		if state.PickPhoto, err = photos.ForMeal(ctx, tx.Client(), state.Pick.ID, state.Pick.At); err != nil {
			return State{}, err
		}
		if state.Backups, state.Stop, err = readCloseBy(ctx, tx, row, state.Pick.Place, now); err != nil {
			return State{}, err
		}
	}
	if state.Pick == nil || row.LockedAt != nil {
		if err := suggest(ctx, tx, row, &state, now); err != nil {
			return State{}, err
		}
	}
	if state.Plan, err = describe(ctx, tx, row, now); err != nil {
		return State{}, err
	}
	if state.LastMeal, err = readLastMeal(ctx, tx.Client(), now); err != nil {
		return State{}, err
	}
	return state, tx.Commit()
}

func lockIn(ctx context.Context, tx *ent.Tx, row *ent.DatePlan, partner auth.Partner, rawPlaceID string, when When, now time.Time) error {
	if when.Day == "" {
		return httpx.FieldErrors{"day": "required"}
	}
	u := tx.DatePlan.UpdateOne(row).SetDay(when.Day).SetMeal(dateplan.Meal(when.Meal))
	if when.Day == dayOf(now) {
		meal := pick.Meal(when.Meal)
		created, err := picker.LockIn(ctx, tx, partner, rawPlaceID, &meal, now)
		if err != nil {
			return err
		}
		return u.SetPlaceID(created.PlaceID).ClearLockedBy().ClearLockedAt().Exec(ctx)
	}
	target, err := picker.Lockable(ctx, tx, rawPlaceID)
	if err != nil {
		return err
	}
	return u.SetPlaceID(target.ID).SetLockedBy(partner.ID).SetLockedAt(now).Exec(ctx)
}

func suggest(ctx context.Context, tx *ent.Tx, row *ent.DatePlan, state *State, now time.Time) error {
	if n := len(row.TurnedDown); n > 0 {
		last := row.TurnedDown[n-1]
		by, err := tx.Partner.Get(ctx, last.By)
		if err != nil {
			return err
		}
		state.TurnedDown = &TurnedDown{Name: last.Name, By: auth.Partner{ID: by.ID, DisplayName: by.DisplayName}}
	}
	if row.PlaceID != nil {
		var err error
		state.Suggestion, err = places.Get(ctx, tx.Client(), row.PlaceID.String(), now)
		return err
	}

	rng := rand.New(rand.NewPCG(rand.Uint64(), rand.Uint64()))
	in := picker.SuggestInput{Exclude: turnedDownIDs(row), Meal: pick.Meal(row.Meal)}
	res, err := picker.Suggest(ctx, tx.Client(), in, rng, now)
	if err != nil {
		return err
	}
	state.Suggestion = res.Place
	state.Exhausted = res.Place == nil && res.PoolSize > 0
	if res.Place == nil {
		return nil
	}
	return tx.DatePlan.UpdateOne(row).SetPlaceID(res.Place.ID).Exec(ctx)
}

func describe(ctx context.Context, tx *ent.Tx, row *ent.DatePlan, now time.Time) (Plan, error) {
	plan := Plan{Meal: row.Meal}
	if day := plannedDay(row, now); day != "" {
		plan.Day = &day
	}
	if row.LockedAt == nil || row.LockedBy == nil {
		return plan, nil
	}
	by, err := tx.Partner.Get(ctx, *row.LockedBy)
	if err != nil {
		return Plan{}, err
	}
	at := row.LockedAt.UTC()
	plan.LockedBy = &auth.Partner{ID: by.ID, DisplayName: by.DisplayName}
	plan.LockedAt = &at
	return plan, nil
}

func (w When) check(now time.Time) error {
	errs := httpx.FieldErrors{}
	if w.Day != "" {
		day, err := parseDay(w.Day)
		today := startOfDay(now)
		if err != nil || day.Before(today) || !day.Before(today.AddDate(0, 0, daysAhead)) {
			errs["day"] = "invalid"
		}
	}
	if w.Meal != "" && dateplan.MealValidator(dateplan.Meal(w.Meal)) != nil {
		errs["meal"] = "invalid"
	}
	if len(errs) > 0 {
		return errs
	}
	return nil
}

func (w When) or(row *ent.DatePlan, now time.Time) When {
	if w.Day == "" {
		w.Day = plannedDay(row, now)
	}
	if w.Meal == "" {
		w.Meal = string(row.Meal)
	}
	return w
}

func shows(row *ent.DatePlan, rawPlaceID string) bool {
	return row.PlaceID != nil && row.PlaceID.String() == rawPlaceID
}

func turnedDownIDs(row *ent.DatePlan) []uuid.UUID {
	ids := make([]uuid.UUID, 0, len(row.TurnedDown))
	for _, t := range row.TurnedDown {
		ids = append(ids, t.PlaceID)
	}
	return ids
}
