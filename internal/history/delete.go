package history

import (
	"context"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

func Delete(ctx context.Context, client *ent.Client, rawID string) error {
	id, err := uuid.Parse(rawID)
	if err != nil {
		return httpx.ErrNotFound
	}
	n, err := client.Pick.Delete().Where(pick.ID(id)).Exec(ctx)
	if err != nil {
		return err
	}
	if n == 0 {
		return httpx.ErrNotFound
	}
	return nil
}
