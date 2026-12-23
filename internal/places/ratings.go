package places

import (
	"context"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/rating"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

const partners = 2

type Rating struct {
	By    auth.Partner `json:"by"`
	Value string       `json:"value"`
}

type RateInput struct {
	Value  string     `json:"value"`
	PickID *uuid.UUID `json:"pickId"`
}

func Rate(ctx context.Context, client *ent.Client, partnerID int, rawID string, in RateInput, now time.Time) (*Place, error) {
	value := rating.Value(in.Value)
	if rating.ValueValidator(value) != nil {
		return nil, httpx.FieldErrors{"value": "invalid"}
	}
	return mutate(ctx, client, rawID, now, func(tx *ent.Tx, cur *ent.Place) error {
		if cur.Status == place.StatusBlacklisted {
			return httpx.ConflictError{Body: httpx.ErrorBody{Error: "conflict"}}
		}
		if in.PickID != nil {
			here, err := tx.Pick.Query().Where(pick.ID(*in.PickID), pick.PlaceID(cur.ID)).Exist(ctx)
			if err != nil {
				return err
			}
			if !here {
				return httpx.FieldErrors{"pickId": "invalid"}
			}
		}
		old, err := tx.Rating.Query().Where(rating.PlaceID(cur.ID), rating.PartnerID(partnerID)).Only(ctx)
		if ent.IsNotFound(err) {
			return tx.Rating.Create().
				SetPlaceID(cur.ID).
				SetPartnerID(partnerID).
				SetValue(value).
				SetRatedAt(now).
				SetNillablePickID(in.PickID).
				Exec(ctx)
		}
		if err != nil {
			return err
		}
		u := tx.Rating.UpdateOne(old).SetValue(value).SetRatedAt(now)
		switch {
		case in.PickID == nil:
			u.ClearPickID().ClearReplaced()
		case old.PickID == nil || *old.PickID != *in.PickID:
			u.SetPickID(*in.PickID).SetReplaced(rating.Replaced(old.Value))
		}
		return u.Exec(ctx)
	})
}

func Unrate(ctx context.Context, client *ent.Client, partnerID int, rawID string, now time.Time) (*Place, error) {
	return mutate(ctx, client, rawID, now, func(tx *ent.Tx, cur *ent.Place) error {
		_, err := tx.Rating.Delete().Where(rating.PlaceID(cur.ID), rating.PartnerID(partnerID)).Exec(ctx)
		return err
	})
}

type Taste struct {
	Rated    bool
	Loved    bool
	Disliked bool
}

func Tastes(ctx context.Context, client *ent.Client, ids []uuid.UUID) (map[uuid.UUID]Taste, error) {
	rows, err := client.Rating.Query().Where(rating.PlaceIDIn(ids...)).All(ctx)
	if err != nil {
		return nil, err
	}
	good := map[uuid.UUID]int{}
	tastes := map[uuid.UUID]Taste{}
	for _, r := range rows {
		t := tastes[r.PlaceID]
		t.Rated = true
		switch r.Value {
		case rating.ValueGood:
			good[r.PlaceID]++
			t.Loved = good[r.PlaceID] == partners
		case rating.ValueBad:
			t.Disliked = true
		}
		tastes[r.PlaceID] = t
	}
	return tastes, nil
}

func RatingsOf(p *ent.Place) []Rating {
	out := make([]Rating, 0, len(p.Edges.Ratings))
	for _, r := range p.Edges.Ratings {
		out = append(out, Rating{By: partnerRef(r.Edges.Partner), Value: string(r.Value)})
	}
	return out
}

func WithRatings(q *ent.RatingQuery) {
	q.WithPartner().Order(ent.Asc(rating.FieldPartnerID))
}
