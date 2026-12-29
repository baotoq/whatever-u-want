package places

import (
	"cmp"
	"context"
	"slices"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/branch"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/textkey"
)

const maxAreaSuggestions = 10

type areaRow struct {
	Area    string `json:"area"`
	AreaKey string `json:"area_key"`
}

func Areas(ctx context.Context, client *ent.Client, prefix string) ([]string, error) {
	key := textkey.Fold(prefix)
	var rows, ofBranches []areaRow
	err := client.Place.Query().
		Where(place.RemovedAtIsNil(), place.AreaKeyNEQ(""), place.AreaKeyHasPrefix(key)).
		Unique(true).
		Select(place.FieldArea, place.FieldAreaKey).
		Scan(ctx, &rows)
	if err != nil {
		return nil, err
	}
	err = client.Branch.Query().
		Where(branch.HasPlaceWith(place.RemovedAtIsNil()), branch.AreaKeyNEQ(""), branch.AreaKeyHasPrefix(key)).
		Unique(true).
		Select(branch.FieldArea, branch.FieldAreaKey).
		Scan(ctx, &ofBranches)
	if err != nil {
		return nil, err
	}
	rows = append(rows, ofBranches...)
	slices.SortStableFunc(rows, func(a, b areaRow) int {
		return cmp.Or(cmp.Compare(a.AreaKey, b.AreaKey), cmp.Compare(a.Area, b.Area))
	})
	rows = slices.CompactFunc(rows, func(a, b areaRow) bool { return a.AreaKey == b.AreaKey })

	items := []string{}
	for _, r := range rows[:min(len(rows), maxAreaSuggestions)] {
		items = append(items, r.Area)
	}
	return items, nil
}

func ExistingArea(ctx context.Context, client *ent.Client, area string) (string, error) {
	key := textkey.Fold(area)
	p, err := client.Place.Query().
		Where(place.AreaKey(key), place.RemovedAtIsNil()).
		Order(ent.Desc(place.FieldUpdatedAt)).
		First(ctx)
	if err == nil {
		return p.Area, nil
	}
	if !ent.IsNotFound(err) {
		return "", err
	}
	b, err := client.Branch.Query().
		Where(branch.AreaKey(key), branch.HasPlaceWith(place.RemovedAtIsNil())).
		First(ctx)
	if ent.IsNotFound(err) {
		return area, nil
	}
	if err != nil {
		return "", err
	}
	return b.Area, nil
}
