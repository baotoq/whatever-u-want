package places

import (
	"context"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/google/uuid"
)

const pictureAddresses = `
SELECT pl.id, own.address, COALESCE(own.address,
	(SELECT '/api/photos/' || mp.id FROM meal_photos mp JOIN picks p ON p.id = mp.pick_id
		WHERE p.place_id = pl.id ORDER BY p.picked_at DESC, p.id DESC LIMIT 1),
	(SELECT '/api/pictures/' || pp.id FROM place_pictures pp WHERE pp.place_id = pl.id))
FROM places pl
LEFT JOIN (SELECT place_id, '/api/photos/' || id AS address FROM meal_photos) own ON own.place_id = pl.id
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
		items[i].OwnPicture, items[i].Picture = a.own, a.shown
	}
	return nil
}
