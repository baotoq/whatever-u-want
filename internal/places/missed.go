package places

import (
	"cmp"
	"context"
	"slices"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/google/uuid"
)

func Missed(ctx context.Context, client *ent.Client, now time.Time) ([]Place, error) {
	rows, err := withEdges(client.Place.Query()).
		Where(place.KindEQ(place.KindFood), place.StatusEQ(place.StatusBeenThere), place.RemovedAtIsNil()).
		All(ctx)
	if err != nil {
		return nil, err
	}
	ids := make([]uuid.UUID, 0, len(rows))
	for _, p := range rows {
		ids = append(ids, p.ID)
	}
	lastPicks, err := LastMeals(ctx, client, ids)
	if err != nil {
		return nil, err
	}

	type entry struct {
		place   Place
		nameKey string
	}
	entries := []entry{}
	for _, p := range rows {
		var lastPick *time.Time
		if last, ok := lastPicks[p.ID]; ok {
			lastPick = &last
		}
		gap := LongUnpicked(p.Status, lastPick, p.CreatedAt, now)
		if gap == nil {
			continue
		}
		out := toPlace(p)
		out.LongUnpicked = gap
		entries = append(entries, entry{place: out, nameKey: p.NameKey})
	}
	slices.SortFunc(entries, func(a, b entry) int {
		return cmp.Or(
			cmp.Compare(b.place.LongUnpicked.Days, a.place.LongUnpicked.Days),
			cmp.Compare(a.nameKey, b.nameKey),
			cmp.Compare(a.place.ID.String(), b.place.ID.String()),
		)
	})

	items := make([]Place, 0, len(entries))
	for _, e := range entries {
		items = append(items, e.place)
	}
	return items, addPictures(ctx, client, items)
}
