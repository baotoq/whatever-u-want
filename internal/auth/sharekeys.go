package auth

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"fmt"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/sharekey"
)

const shareKeyPrefix = "wuw_"

type ShareKey struct {
	CreatedAt  time.Time  `json:"createdAt"`
	LastUsedAt *time.Time `json:"lastUsedAt"`
}

func NewShareKey(ctx context.Context, client *ent.Client, partnerID int, now time.Time) (string, error) {
	raw := make([]byte, sessionTokenLen)
	if _, err := rand.Read(raw); err != nil {
		return "", err
	}
	key := shareKeyPrefix + base64.RawURLEncoding.EncodeToString(raw)
	err := client.ShareKey.Create().
		SetPartnerID(partnerID).
		SetKeyHash(hashToken(key)).
		SetCreatedAt(now).
		OnConflictColumns(sharekey.FieldPartnerID).
		Update(func(u *ent.ShareKeyUpsert) {
			u.SetKeyHash(hashToken(key))
			u.SetCreatedAt(now)
			u.ClearLastUsedAt()
		}).
		Exec(ctx)
	if err != nil {
		return "", fmt.Errorf("save share key: %w", err)
	}
	return key, nil
}

func ReadShareKey(ctx context.Context, client *ent.Client, partnerID int) (*ShareKey, error) {
	row, err := client.ShareKey.Query().Where(sharekey.PartnerID(partnerID)).Only(ctx)
	if ent.IsNotFound(err) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("load share key: %w", err)
	}
	key := &ShareKey{CreatedAt: row.CreatedAt.UTC()}
	if row.LastUsedAt != nil {
		used := row.LastUsedAt.UTC()
		key.LastUsedAt = &used
	}
	return key, nil
}

func DropShareKey(ctx context.Context, client *ent.Client, partnerID int) error {
	_, err := client.ShareKey.Delete().Where(sharekey.PartnerID(partnerID)).Exec(ctx)
	return err
}

func PartnerOfShareKey(ctx context.Context, client *ent.Client, key string, now time.Time) (Partner, error) {
	if key == "" {
		return Partner{}, ErrUnauthenticated
	}
	row, err := client.ShareKey.Query().Where(sharekey.KeyHash(hashToken(key))).WithPartner().Only(ctx)
	if ent.IsNotFound(err) {
		return Partner{}, ErrUnauthenticated
	}
	if err != nil {
		return Partner{}, fmt.Errorf("load share key: %w", err)
	}
	if err := client.ShareKey.UpdateOne(row).SetLastUsedAt(now).Exec(ctx); err != nil {
		return Partner{}, fmt.Errorf("note use of share key: %w", err)
	}
	return Partner{ID: row.Edges.Partner.ID, DisplayName: row.Edges.Partner.DisplayName}, nil
}
