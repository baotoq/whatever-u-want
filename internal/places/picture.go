package places

import (
	"context"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/google/uuid"
)

const pictureAddresses = `
SELECT pl.id, COALESCE(
	(SELECT '/api/photos/' || mp.id FROM meal_photos mp JOIN picks p ON p.id = mp.pick_id
		WHERE p.place_id = pl.id ORDER BY p.picked_at DESC, p.id DESC LIMIT 1),
	(SELECT '/api/pictures/' || pp.id FROM place_pictures pp WHERE pp.place_id = pl.id))
FROM places pl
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
	addresses := map[uuid.UUID]*string{}
	for rows.Next() {
		var id uuid.UUID
		var address *string
		if err := rows.Scan(&id, &address); err != nil {
			return err
		}
		addresses[id] = address
	}
	if err := rows.Err(); err != nil {
		return err
	}
	for i := range items {
		items[i].Picture = addresses[items[i].ID]
	}
	return nil
}
