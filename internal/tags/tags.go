package tags

import (
	"context"
	"strings"
	"unicode/utf8"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/tag"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/textkey"
	"github.com/google/uuid"
)

const MaxNameLen = 30

type Tag struct {
	ID   uuid.UUID `json:"id"`
	Name string    `json:"name"`
}

type WithCount struct {
	Tag
	PlaceCount int `json:"placeCount"`
}

func NormalizeName(raw string) (name, key, code string) {
	name = strings.Join(strings.Fields(raw), " ")
	switch n := utf8.RuneCountInString(name); {
	case n == 0:
		return "", "", "required"
	case n > MaxNameLen:
		return "", "", "too_long"
	}
	return name, textkey.Fold(name), ""
}

func EnsureByNames(ctx context.Context, client *ent.Client, names []string) ([]*ent.Tag, error) {
	if len(names) == 0 {
		return nil, nil
	}
	keys := make([]string, 0, len(names))
	creates := make([]*ent.TagCreate, 0, len(names))
	seen := make(map[string]bool, len(names))
	for _, raw := range names {
		name, key, code := NormalizeName(raw)
		if code != "" {
			return nil, httpx.FieldErrors{"tags": code}
		}
		if seen[key] {
			continue
		}
		seen[key] = true
		keys = append(keys, key)
		creates = append(creates, client.Tag.Create().SetName(name).SetNameKey(key))
	}

	err := client.Tag.CreateBulk(creates...).
		OnConflictColumns(tag.FieldNameKey).
		DoNothing().
		Exec(ctx)
	if err != nil {
		return nil, err
	}
	return client.Tag.Query().Where(tag.NameKeyIn(keys...)).Order(ent.Asc(tag.FieldNameKey)).All(ctx)
}

func List(ctx context.Context, client *ent.Client) ([]WithCount, error) {
	rows, err := client.QueryContext(ctx, `
		SELECT t.id, t.name, count(p.id)
		FROM tags t
		LEFT JOIN tag_places tp ON tp.tag_id = t.id
		LEFT JOIN places p ON p.id = tp.place_id AND p.removed_at IS NULL
		GROUP BY t.id, t.name, t.name_key
		ORDER BY t.name_key`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := []WithCount{}
	for rows.Next() {
		var item WithCount
		if err := rows.Scan(&item.ID, &item.Name, &item.PlaceCount); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}
