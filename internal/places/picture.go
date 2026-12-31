package places

import (
	"context"
	"strings"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/google/uuid"
)

const pictureAddresses = `
SELECT pl.id, own.addresses, COALESCE(split_part(own.addresses, ',', 1),
	(SELECT '/api/photos/' || mp.id FROM meal_photos mp JOIN picks p ON p.id = mp.pick_id
		WHERE p.place_id = pl.id ORDER BY p.picked_at DESC, p.id DESC LIMIT 1),
	(SELECT '/api/pictures/' || pp.id FROM place_pictures pp WHERE pp.place_id = pl.id))
FROM places pl
LEFT JOIN LATERAL (
	SELECT string_agg('/api/photos/' || id, ',' ORDER BY cover_at DESC NULLS LAST, added_at, id) AS addresses
	FROM meal_photos WHERE place_id = pl.id) own ON true
WHERE pl.id = ANY($1::text[]::uuid[])`

func addPictures(ctx context.Context, client *ent.Client, items []Place) error {
	if len(items) == 0 {
		return nil
	}
	ids := make([]string, len(items))
	for i, p := range items {
		ids[i] = p.ID.String()
	}
	rows, err := client.QueryContext(ctx, pictureAddresses, ids)
	if err != nil {
		return err
	}
	defer rows.Close()
	type addresses struct{ own, shown *string }
	found := map[uuid.UUID]addresses{}
	for rows.Next() {
		var id uuid.UUID
		var a addresses
		if err := rows.Scan(&id, &a.own, &a.shown); err != nil {
			return err
		}
		found[id] = a
	}
	if err := rows.Err(); err != nil {
		return err
	}
	for i := range items {
		a := found[items[i].ID]
		items[i].Picture, items[i].OwnPictures = a.shown, []string{}
		if a.own != nil {
			items[i].OwnPictures = strings.Split(*a.own, ",")
		}
	}
	return nil
}
