package places

import (
	"context"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/textkey"
)

const maxAreaSuggestions = 10

func Areas(ctx context.Context, client *ent.Client, prefix string) ([]string, error) {
	var rows []struct {
		Area    string `json:"area"`
		AreaKey string `json:"area_key"`
	}
	err := client.Place.Query().
		Where(
			place.RemovedAtIsNil(),
			place.AreaKeyNEQ(""),
			place.AreaKeyHasPrefix(textkey.Fold(prefix)),
		).
		Order(ent.Asc(place.FieldAreaKey), ent.Asc(place.FieldArea)).
		Unique(true).
		Select(place.FieldArea, place.FieldAreaKey).
		Scan(ctx, &rows)
	if err != nil {
		return nil, err
	}

	items := []string{}
	seen := map[string]bool{}
	for _, r := range rows {
		if seen[r.AreaKey] {
			continue
		}
		seen[r.AreaKey] = true
		items = append(items, r.Area)
		if len(items) == maxAreaSuggestions {
			break
		}
	}
	return items, nil
}

func ExistingArea(ctx context.Context, client *ent.Client, area string) (string, error) {
	p, err := client.Place.Query().
		Where(place.AreaKey(textkey.Fold(area)), place.RemovedAtIsNil()).
		Order(ent.Desc(place.FieldUpdatedAt)).
		First(ctx)
	if ent.IsNotFound(err) {
		return area, nil
	}
	if err != nil {
		return "", err
	}
	return p.Area, nil
}
