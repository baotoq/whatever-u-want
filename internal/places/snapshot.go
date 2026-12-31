package places

import (
	"context"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/tag"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/tags"
	"github.com/google/uuid"
)

type Snapshot struct {
	SavedAt          time.Time        `json:"savedAt"`
	Partner          auth.Partner     `json:"partner"`
	SessionExpiresAt time.Time        `json:"sessionExpiresAt"`
	Places           []Place          `json:"places"`
	Tags             []tags.WithCount `json:"tags"`
	TodayPick        any              `json:"todayPick"`
	Today            any              `json:"today"`
}

func TakeSnapshot(ctx context.Context, client *ent.Client, session auth.Authenticated, todayPick, today any, now time.Time) (Snapshot, error) {
	rows, err := withEdges(client.Place.Query()).
		Where(place.RemovedAtIsNil()).
		Order(ent.Desc(place.FieldCreatedAt), ent.Desc(place.FieldID)).
		All(ctx)
	if err != nil {
		return Snapshot{}, err
	}
	ids := make([]uuid.UUID, 0, len(rows))
	for _, p := range rows {
		ids = append(ids, p.ID)
	}
	last, err := latestPicks(ctx, client, ids)
	if err != nil {
		return Snapshot{}, err
	}
	tagList, err := tags.List(ctx, client, tag.KindFood)
	if err != nil {
		return Snapshot{}, err
	}

	snap := Snapshot{
		SavedAt:          now.UTC(),
		Partner:          session.Partner,
		SessionExpiresAt: session.ExpiresAt.UTC(),
		Places:           make([]Place, 0, len(rows)),
		Tags:             tagList,
		TodayPick:        todayPick,
		Today:            today,
	}
	for _, p := range rows {
		out := toPlace(p)
		out.LastPick = last[p.ID]
		var at *time.Time
		if out.LastPick != nil {
			at = &out.LastPick.At
		}
		if p.Kind == place.KindFood {
			out.LongUnpicked = LongUnpicked(p.Status, at, p.CreatedAt, now)
		}
		snap.Places = append(snap.Places, out)
	}
	return snap, addPictures(ctx, client, snap.Places)
}

func latestPicks(ctx context.Context, client *ent.Client, ids []uuid.UUID) (map[uuid.UUID]*PickRef, error) {
	refs := make(map[uuid.UUID]*PickRef, len(ids))
	if len(ids) == 0 {
		return refs, nil
	}
	picks, err := client.Pick.Query().
		Where(pick.PlaceIDIn(ids...), notReplaced).
		Order(ent.Desc(pick.FieldPickedAt), ent.Desc(pick.FieldID)).
		WithPicker().
		All(ctx)
	if err != nil {
		return nil, err
	}
	for _, p := range picks {
		if _, seen := refs[p.PlaceID]; !seen {
			refs[p.PlaceID] = &PickRef{By: partnerRef(p.Edges.Picker), At: p.PickedAt.UTC()}
		}
	}
	return refs, nil
}
