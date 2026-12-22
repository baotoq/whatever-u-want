package places

import (
	"context"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/google/uuid"
)

func TestSnapshotHoldsEveryPlaceThatIsNotRemoved(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	create := func(name string) uuid.UUID {
		p, err := Create(ctx, client, 1, CreateInput{Name: name}, t0)
		if err != nil {
			t.Fatalf("create %q: %v", name, err)
		}
		return p.ID
	}
	twice := create("Phở Thìn")
	never := create("Bún bò")
	blacklisted := create("Lẩu dê")
	removed := create("Ốc Đào")
	if _, err := Blacklist(ctx, client, 2, blacklisted.String(), BlacklistInput{Reason: ptr("đông quá")}, t0); err != nil {
		t.Fatalf("blacklist: %v", err)
	}
	if err := Remove(ctx, client, 1, removed.String(), t0); err != nil {
		t.Fatalf("remove: %v", err)
	}
	client.Pick.Create().SetPlaceID(twice).SetPickedBy(1).SetPickedAt(t0.Add(-48 * time.Hour)).ExecX(ctx)
	client.Pick.Create().SetPlaceID(twice).SetPickedBy(2).SetPickedAt(t0.Add(-time.Hour)).ExecX(ctx)
	session := auth.Authenticated{Partner: auth.Partner{ID: 1, DisplayName: "Anh"}, ExpiresAt: t0.Add(30 * 24 * time.Hour)}

	// Act
	snap, err := TakeSnapshot(ctx, client, session, nil, nil, t0)

	// Assert
	if err != nil {
		t.Fatalf("TakeSnapshot: %v", err)
	}
	got := map[uuid.UUID]Place{}
	for _, p := range snap.Places {
		got[p.ID] = p
	}
	if len(got) != 3 {
		t.Fatalf("snapshot holds %d places, want 3", len(got))
	}
	if _, ok := got[removed]; ok {
		t.Error("removed place is in the snapshot")
	}
	if p := got[blacklisted]; p.Status != string(place.StatusBlacklisted) || p.Blacklist == nil || p.Blacklist.Reason != "đông quá" {
		t.Errorf("blacklisted place = %+v, want its blacklist record", p.Blacklist)
	}
	if p := got[twice]; p.LastPick == nil || p.LastPick.By.ID != 2 || !p.LastPick.At.Equal(t0.Add(-time.Hour)) {
		t.Errorf("lastPick = %+v, want the later pick by Em", p.LastPick)
	}
	if p := got[never]; p.LastPick != nil {
		t.Errorf("never picked place has lastPick %+v", p.LastPick)
	}
	if !snap.SessionExpiresAt.Equal(session.ExpiresAt) || snap.Partner.ID != 1 {
		t.Errorf("session fields = %v %+v", snap.SessionExpiresAt, snap.Partner)
	}
}
