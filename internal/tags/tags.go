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

type CreateInput struct {
	// Kind is food when empty.
	Kind string `json:"kind"`
	Name string `json:"name"`
}

type RenameInput struct {
	Name  string `json:"name"`
	Merge bool   `json:"merge"`
}

type conflictBody struct {
	Error  string    `json:"error"`
	Target WithCount `json:"target"`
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

// ParseKind reads the kind of place whose tags are asked for; food when none is.
func ParseKind(raw string) (tag.Kind, error) {
	if raw == "" {
		return tag.KindFood, nil
	}
	kind := tag.Kind(raw)
	if tag.KindValidator(kind) != nil {
		return "", httpx.FieldErrors{"kind": "invalid"}
	}
	return kind, nil
}

func EnsureByNames(ctx context.Context, client *ent.Client, kind tag.Kind, names []string) ([]*ent.Tag, error) {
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
		creates = append(creates, client.Tag.Create().SetKind(kind).SetName(name).SetNameKey(key))
	}

	err := client.Tag.CreateBulk(creates...).
		OnConflictColumns(tag.FieldKind, tag.FieldNameKey).
		DoNothing().
		Exec(ctx)
	if err != nil {
		return nil, err
	}
	return client.Tag.Query().Where(tag.KindEQ(kind), tag.NameKeyIn(keys...)).Order(ent.Asc(tag.FieldNameKey)).All(ctx)
}

func List(ctx context.Context, client *ent.Client, kind tag.Kind) ([]WithCount, error) {
	return listWithCounts(ctx, client, nil, &kind)
}

func Create(ctx context.Context, client *ent.Client, in CreateInput) (WithCount, bool, error) {
	kind, err := ParseKind(in.Kind)
	if err != nil {
		return WithCount{}, false, err
	}
	name, key, code := NormalizeName(in.Name)
	if code != "" {
		return WithCount{}, false, httpx.FieldErrors{"name": code}
	}
	existed, err := client.Tag.Query().Where(tag.KindEQ(kind), tag.NameKey(key)).Exist(ctx)
	if err != nil {
		return WithCount{}, false, err
	}
	linked, err := EnsureByNames(ctx, client, kind, []string{name})
	if err != nil {
		return WithCount{}, false, err
	}
	out, err := getWithCount(ctx, client, linked[0].ID)
	return out, !existed, err
}

func Rename(ctx context.Context, client *ent.Client, rawID string, in RenameInput) (WithCount, error) {
	id, err := uuid.Parse(rawID)
	if err != nil {
		return WithCount{}, httpx.ErrNotFound
	}
	name, key, code := NormalizeName(in.Name)
	if code != "" {
		return WithCount{}, httpx.FieldErrors{"name": code}
	}

	resultID := id
	err = inTx(ctx, client, func(tx *ent.Tx) error {
		source, err := tx.Tag.Query().Where(tag.ID(id)).ForUpdate().Only(ctx)
		if ent.IsNotFound(err) {
			return httpx.ErrNotFound
		}
		if err != nil {
			return err
		}
		target, err := tx.Tag.Query().Where(tag.KindEQ(source.Kind), tag.NameKey(key), tag.IDNEQ(id)).ForUpdate().Only(ctx)
		if ent.IsNotFound(err) {
			return tx.Tag.UpdateOneID(source.ID).SetName(name).SetNameKey(key).Exec(ctx)
		}
		if err != nil {
			return err
		}
		if !in.Merge {
			current, err := getWithCount(ctx, tx.Client(), target.ID)
			if err != nil {
				return err
			}
			return httpx.ConflictError{Body: conflictBody{Error: "conflict", Target: current}}
		}
		_, err = tx.ExecContext(ctx, `
			INSERT INTO tag_places (tag_id, place_id)
			SELECT $1, place_id FROM tag_places WHERE tag_id = $2
			ON CONFLICT DO NOTHING`, target.ID, source.ID)
		if err != nil {
			return err
		}
		resultID = target.ID
		return tx.Tag.DeleteOneID(source.ID).Exec(ctx)
	})
	if err != nil {
		return WithCount{}, err
	}
	return getWithCount(ctx, client, resultID)
}

func Delete(ctx context.Context, client *ent.Client, rawID string) error {
	id, err := uuid.Parse(rawID)
	if err != nil {
		return httpx.ErrNotFound
	}
	err = client.Tag.DeleteOneID(id).Exec(ctx)
	if ent.IsNotFound(err) {
		return httpx.ErrNotFound
	}
	return err
}

func getWithCount(ctx context.Context, client *ent.Client, id uuid.UUID) (WithCount, error) {
	items, err := listWithCounts(ctx, client, &id, nil)
	if err != nil {
		return WithCount{}, err
	}
	if len(items) == 0 {
		return WithCount{}, httpx.ErrNotFound
	}
	return items[0], nil
}

func listWithCounts(ctx context.Context, client *ent.Client, id *uuid.UUID, kind *tag.Kind) ([]WithCount, error) {
	rows, err := client.QueryContext(ctx, `
		SELECT t.id, t.name, count(p.id)
		FROM tags t
		LEFT JOIN tag_places tp ON tp.tag_id = t.id
		LEFT JOIN places p ON p.id = tp.place_id AND p.removed_at IS NULL
		WHERE ($1::uuid IS NULL OR t.id = $1::uuid) AND ($2::text IS NULL OR t.kind = $2::text)
		GROUP BY t.id, t.name, t.name_key
		ORDER BY t.name_key`, id, kind)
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
