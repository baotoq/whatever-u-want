package auth

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"fmt"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/session"
)

const (
	SessionTTL      = 30 * 24 * time.Hour
	slideInterval   = time.Hour
	sessionTokenLen = 32
)

var ErrUnauthenticated = errors.New("unauthenticated")

type Partner struct {
	ID          int    `json:"id"`
	DisplayName string `json:"displayName"`
}

type Authenticated struct {
	Partner   Partner
	Refreshed bool
	ExpiresAt time.Time
}

func createSession(ctx context.Context, client *ent.Client, partnerID int, now time.Time) (string, time.Time, error) {
	raw := make([]byte, sessionTokenLen)
	if _, err := rand.Read(raw); err != nil {
		return "", time.Time{}, err
	}
	token := base64.RawURLEncoding.EncodeToString(raw)
	expires := now.Add(SessionTTL)
	err := client.Session.Create().
		SetPartnerID(partnerID).
		SetTokenHash(hashToken(token)).
		SetCreatedAt(now).
		SetLastSeenAt(now).
		SetExpiresAt(expires).
		Exec(ctx)
	if err != nil {
		return "", time.Time{}, fmt.Errorf("create session: %w", err)
	}
	return token, expires, nil
}

func Authenticate(ctx context.Context, client *ent.Client, token string, now time.Time) (Authenticated, error) {
	if token == "" {
		return Authenticated{}, ErrUnauthenticated
	}
	s, err := client.Session.Query().
		Where(session.TokenHash(hashToken(token))).
		WithPartner().
		Only(ctx)
	if ent.IsNotFound(err) {
		return Authenticated{}, ErrUnauthenticated
	}
	if err != nil {
		return Authenticated{}, fmt.Errorf("load session: %w", err)
	}
	if !now.Before(s.ExpiresAt) {
		if err := client.Session.DeleteOneID(s.ID).Exec(ctx); err != nil && !ent.IsNotFound(err) {
			return Authenticated{}, fmt.Errorf("delete expired session: %w", err)
		}
		return Authenticated{}, ErrUnauthenticated
	}

	result := Authenticated{
		Partner:   Partner{ID: s.Edges.Partner.ID, DisplayName: s.Edges.Partner.DisplayName},
		ExpiresAt: s.ExpiresAt,
	}
	if now.Sub(s.LastSeenAt) >= slideInterval {
		expires := now.Add(SessionTTL)
		if err := client.Session.UpdateOneID(s.ID).SetLastSeenAt(now).SetExpiresAt(expires).Exec(ctx); err != nil {
			return Authenticated{}, fmt.Errorf("slide session: %w", err)
		}
		result.Refreshed = true
		result.ExpiresAt = expires
	}
	return result, nil
}

func SignOut(ctx context.Context, client *ent.Client, token string) error {
	if token == "" {
		return nil
	}
	_, err := client.Session.Delete().Where(session.TokenHash(hashToken(token))).Exec(ctx)
	return err
}

func hashToken(token string) []byte {
	sum := sha256.Sum256([]byte(token))
	return sum[:]
}
