package places

import (
	"context"
	"errors"
	"slices"
	"time"
	"unicode/utf8"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/blacklistentry"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/tag"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/tags"
	"github.com/baotoq/whatever-u-want/internal/textkey"
	"github.com/google/uuid"
)

const maxReasonLen = 500

type UpdateInput struct {
	Name         Optional[string]   `json:"name"`
	Dishes       Optional[string]   `json:"dishes"`
	Area         Optional[string]   `json:"area"`
	PriceBand    Optional[string]   `json:"priceBand"`
	MapsURL      Optional[string]   `json:"mapsUrl"`
	MapsPlaceID  Optional[string]   `json:"mapsPlaceId"`
	Note         Optional[string]   `json:"note"`
	Tags         Optional[[]string] `json:"tags"`
	Position     *Point             `json:"position"`
	DropPosition bool               `json:"dropPosition"`

	Branches Optional[[]BranchInput] `json:"branches"`
}

type StatusInput struct {
	Status string `json:"status"`
}

type BlacklistInput struct {
	Reason *string `json:"reason"`
}

func Update(ctx context.Context, client *ent.Client, partnerID int, rawID string, in UpdateInput, now time.Time) (*Place, error) {
	return mutate(ctx, client, rawID, now, func(tx *ent.Tx, cur *ent.Place) error {
		merged := CreateInput{
			Kind:        string(cur.Kind),
			Name:        cur.Name,
			Dishes:      &cur.Dishes,
			Area:        &cur.Area,
			MapsURL:     &cur.MapsURL,
			MapsPlaceID: &cur.MapsPlaceID,
			Note:        &cur.Note,
			Position:    in.Position,
		}
		if cur.PriceBand != nil {
			band := string(*cur.PriceBand)
			merged.PriceBand = &band
		}
		if in.Name.Set {
			merged.Name = deref(in.Name.Value)
		}
		for _, o := range []struct {
			in  Optional[string]
			dst **string
		}{
			{in.Dishes, &merged.Dishes},
			{in.Area, &merged.Area},
			{in.PriceBand, &merged.PriceBand},
			{in.MapsURL, &merged.MapsURL},
			{in.Note, &merged.Note},
		} {
			if o.in.Set {
				*o.dst = o.in.Value
			}
		}
		if in.MapsURL.Set && trimmed(in.MapsURL.Value) != cur.MapsURL {
			merged.MapsPlaceID = nil
		}
		if in.MapsPlaceID.Set {
			merged.MapsPlaceID = in.MapsPlaceID.Value
		}
		if in.Tags.Set && in.Tags.Value != nil {
			merged.Tags = *in.Tags.Value
		}

		f, err := validate(merged)
		if err != nil {
			return err
		}
		if in.Branches.Set && in.Branches.Value != nil {
			branches, err := validateBranches(*in.Branches.Value, f)
			if err != nil {
				return err
			}
			if err := replaceBranches(ctx, tx, cur.ID, branches); err != nil {
				return err
			}
		}
		u := tx.Place.UpdateOneID(cur.ID).
			SetName(f.name).
			SetNameKey(textkey.Fold(f.name)).
			SetDishes(f.dishes).
			SetDishesKey(textkey.Fold(f.dishes)).
			SetArea(f.area).
			SetAreaKey(textkey.Fold(f.area)).
			SetMapsURL(f.mapsURL).
			SetMapsPlaceID(f.mapsPlaceID).
			SetNote(f.note).
			SetFillChecked(false).
			SetUpdatedBy(partnerID).
			SetUpdatedAt(now)
		if f.area != cur.Area {
			u.SetAreaFill(place.AreaFillClosed)
		}
		if f.priceBand != nil {
			u.SetPriceBand(*f.priceBand)
		} else {
			u.ClearPriceBand()
		}
		if pos, changed := positionAfterUpdate(cur, f, in.DropPosition); changed {
			pos.apply(u)
		}
		if in.Tags.Set {
			linked, err := tags.EnsureByNames(ctx, tx.Client(), tag.Kind(cur.Kind), merged.Tags)
			if err != nil {
				return err
			}
			before, err := cur.QueryTags().IDs(ctx)
			if err != nil {
				return err
			}
			added := func(t *ent.Tag) bool { return !slices.Contains(before, t.ID) }
			if len(linked) != len(before) || slices.ContainsFunc(linked, added) {
				u.SetTagsFill(place.TagsFillClosed)
			}
			u.ClearTags().AddTags(linked...)
		}
		return u.Exec(ctx)
	})
}

func SetStatus(ctx context.Context, client *ent.Client, partnerID int, rawID string, in StatusInput, now time.Time) (*Place, error) {
	want := place.Status(in.Status)
	if place.StatusValidator(want) != nil {
		return nil, httpx.FieldErrors{"status": "invalid"}
	}
	return mutate(ctx, client, rawID, now, func(tx *ent.Tx, cur *ent.Place) error {
		next, err := NextForStatusChange(cur.Status, want)
		if err != nil {
			return statusError(err)
		}
		return tx.Place.UpdateOneID(cur.ID).
			SetStatus(next).
			SetRegular(cur.Regular && next == place.StatusBeenThere).
			SetUpdatedBy(partnerID).
			SetUpdatedAt(now).
			Exec(ctx)
	})
}

// SetRegular also marks the place as visited: a regular is a place they have been to.
func SetRegular(ctx context.Context, client *ent.Client, partnerID int, rawID string, regular bool, now time.Time) (*Place, error) {
	return mutate(ctx, client, rawID, now, func(tx *ent.Tx, cur *ent.Place) error {
		if cur.Status == place.StatusBlacklisted {
			return statusError(ErrIsBlacklisted)
		}
		next := cur.Status
		if regular {
			next = place.StatusBeenThere
		}
		return tx.Place.UpdateOneID(cur.ID).
			SetStatus(next).
			SetRegular(regular).
			SetUpdatedBy(partnerID).
			SetUpdatedAt(now).
			Exec(ctx)
	})
}

func Blacklist(ctx context.Context, client *ent.Client, partnerID int, rawID string, in BlacklistInput, now time.Time) (*Place, error) {
	reason := trimmed(in.Reason)
	if utf8.RuneCountInString(reason) > maxReasonLen {
		return nil, httpx.FieldErrors{"reason": "too_long"}
	}
	return mutate(ctx, client, rawID, now, func(tx *ent.Tx, cur *ent.Place) error {
		previous, err := PreviousForBlacklist(cur.Status)
		if err != nil {
			return statusError(err)
		}
		err = tx.BlacklistEntry.Create().
			SetPlaceID(cur.ID).
			SetBlacklistedBy(partnerID).
			SetBlacklistedAt(now).
			SetReason(reason).
			SetPreviousStatus(blacklistentry.PreviousStatus(previous)).
			Exec(ctx)
		if err != nil {
			return err
		}
		return tx.Place.UpdateOneID(cur.ID).
			SetStatus(place.StatusBlacklisted).
			SetUpdatedBy(partnerID).
			SetUpdatedAt(now).
			Exec(ctx)
	})
}

func RestoreFromBlacklist(ctx context.Context, client *ent.Client, partnerID int, rawID string, now time.Time) (*Place, error) {
	return mutate(ctx, client, rawID, now, func(tx *ent.Tx, cur *ent.Place) error {
		if cur.Status != place.StatusBlacklisted {
			return statusError(ErrNotBlacklisted)
		}
		entry, err := tx.BlacklistEntry.Query().
			Where(blacklistentry.PlaceID(cur.ID), blacklistentry.RestoredAtIsNil()).
			Only(ctx)
		if err != nil {
			return err
		}
		next, err := NextForRestore(cur.Status, place.Status(entry.PreviousStatus))
		if err != nil {
			return statusError(err)
		}
		if err := tx.BlacklistEntry.UpdateOneID(entry.ID).SetRestoredBy(partnerID).SetRestoredAt(now).Exec(ctx); err != nil {
			return err
		}
		return tx.Place.UpdateOneID(cur.ID).
			SetStatus(next).
			SetUpdatedBy(partnerID).
			SetUpdatedAt(now).
			Exec(ctx)
	})
}

func Remove(ctx context.Context, client *ent.Client, partnerID int, rawID string, now time.Time) error {
	_, err := mutate(ctx, client, rawID, now, func(tx *ent.Tx, cur *ent.Place) error {
		return tx.Place.UpdateOneID(cur.ID).
			SetRemovedAt(now).
			SetRemovedBy(partnerID).
			SetUpdatedBy(partnerID).
			SetUpdatedAt(now).
			Exec(ctx)
	})
	return err
}

func RestoreRemoved(ctx context.Context, client *ent.Client, partnerID int, rawID string, now time.Time) (*Place, error) {
	id, err := uuid.Parse(rawID)
	if err != nil {
		return nil, httpx.ErrNotFound
	}
	err = inTx(ctx, client, func(tx *ent.Tx) error {
		cur, err := tx.Place.Query().
			Where(place.ID(id), place.RemovedAtGT(now.Add(-RestoreWindow))).
			ForUpdate().
			Only(ctx)
		if ent.IsNotFound(err) {
			return httpx.ErrNotFound
		}
		if err != nil {
			return err
		}
		return tx.Place.UpdateOneID(cur.ID).
			ClearRemovedAt().
			ClearRemovedBy().
			SetUpdatedBy(partnerID).
			SetUpdatedAt(now).
			Exec(ctx)
	})
	if err != nil {
		return nil, err
	}
	return get(ctx, client, id, now)
}

func ListRemoved(ctx context.Context, client *ent.Client, now time.Time) ([]Place, error) {
	rows, err := withEdges(client.Place.Query()).
		Where(place.RemovedAtGT(now.Add(-RestoreWindow))).
		Order(ent.Desc(place.FieldRemovedAt)).
		All(ctx)
	if err != nil {
		return nil, err
	}
	items := make([]Place, 0, len(rows))
	for _, p := range rows {
		items = append(items, toPlace(p))
	}
	return items, nil
}

func mutate(ctx context.Context, client *ent.Client, rawID string, now time.Time, fn func(*ent.Tx, *ent.Place) error) (*Place, error) {
	id, err := uuid.Parse(rawID)
	if err != nil {
		return nil, httpx.ErrNotFound
	}
	err = inTx(ctx, client, func(tx *ent.Tx) error {
		cur, err := tx.Place.Query().
			Where(place.ID(id), place.RemovedAtIsNil()).
			ForUpdate().
			Only(ctx)
		if ent.IsNotFound(err) {
			return httpx.ErrNotFound
		}
		if err != nil {
			return err
		}
		return fn(tx, cur)
	})
	if err != nil {
		return nil, err
	}
	return get(ctx, client, id, now)
}

func inTx(ctx context.Context, client *ent.Client, fn func(*ent.Tx) error) error {
	tx, err := client.Tx(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()
	if err := fn(tx); err != nil {
		return err
	}
	return tx.Commit()
}

func statusError(err error) error {
	if errors.Is(err, ErrUseBlacklist) {
		return httpx.FieldErrors{"status": "invalid"}
	}
	return httpx.ConflictError{Body: httpx.ErrorBody{Error: "conflict"}}
}
