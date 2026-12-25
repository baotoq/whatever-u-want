package auth

import (
	"context"
	"errors"
	"testing"
	"time"
)

func TestAShareKeyWorksUntilItIsReplacedOrDropped(t *testing.T) {
	// Arrange
	client := setupPartners(t)
	ctx := context.Background()
	old, err1 := NewShareKey(ctx, client, 1, t0)
	others, err2 := NewShareKey(ctx, client, 2, t0)
	if err := errors.Join(err1, err2); err != nil {
		t.Fatal(err)
	}
	whose := func(key string) (string, error) {
		p, err := PartnerOfShareKey(ctx, client, key, t0.Add(time.Hour))
		return p.DisplayName, err
	}

	// Act
	first, firstErr := whose(old)
	used, usedErr := ReadShareKey(ctx, client, 1)
	current, currentErr := NewShareKey(ctx, client, 1, t0.Add(2*time.Hour))
	_, oldErr := whose(old)
	second, secondErr := whose(current)
	dropErr := DropShareKey(ctx, client, 1)
	_, droppedErr := whose(current)
	left, leftErr := ReadShareKey(ctx, client, 1)
	other, otherErr := whose(others)
	_, emptyErr := whose("")

	// Assert
	if err := errors.Join(firstErr, usedErr, currentErr, secondErr, dropErr, leftErr, otherErr); err != nil {
		t.Fatal(err)
	}
	if first != "Anh" || second != "Anh" || other != "Em" {
		t.Errorf("keys belong to %q, %q and %q", first, second, other)
	}
	if used == nil || used.LastUsedAt == nil || !used.LastUsedAt.Equal(t0.Add(time.Hour)) || left != nil {
		t.Errorf("shown key = %+v, after dropping it %+v", used, left)
	}
	for name, err := range map[string]error{"replaced": oldErr, "dropped": droppedErr, "empty": emptyErr} {
		if !errors.Is(err, ErrUnauthenticated) {
			t.Errorf("%s key: %v, want ErrUnauthenticated", name, err)
		}
	}
}
