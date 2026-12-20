package places

import (
	"context"
	"encoding/json"
	"errors"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/blacklistentry"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

func createPlace(t *testing.T, client *ent.Client, in CreateInput) *Place {
	t.Helper()
	p, err := Create(context.Background(), client, 1, in, t0)
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	return p
}

func TestUpdateAppliesPartialChangesNullClearsAndReplacesTags(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	p := createPlace(t, client, CreateInput{
		Name: "Phở Thìn", Dishes: ptr("phở tái"), Area: ptr("Quận 1"), PriceBand: ptr("under_100k"), Tags: []string{"việt", "rẻ"},
	})
	var in UpdateInput
	if err := json.Unmarshal([]byte(`{"area":"Đống Đa","priceBand":null,"tags":["cay"]}`), &in); err != nil {
		t.Fatalf("decode: %v", err)
	}

	// Act
	got, err := Update(ctx, client, 2, p.ID.String(), in, t0.Add(time.Hour))

	// Assert
	if err != nil {
		t.Fatalf("update: %v", err)
	}
	if got.Name != "Phở Thìn" || got.Dishes != "phở tái" {
		t.Errorf("omitted fields changed: %q %q", got.Name, got.Dishes)
	}
	if got.Area != "Đống Đa" || got.PriceBand != nil {
		t.Errorf("area/price = %q/%v", got.Area, got.PriceBand)
	}
	if len(got.Tags) != 1 || got.Tags[0].Name != "cay" {
		t.Errorf("tags = %+v", got.Tags)
	}
	if got.UpdatedBy.ID != 2 || got.CreatedBy.ID != 1 {
		t.Errorf("audit = created %d, updated %d", got.CreatedBy.ID, got.UpdatedBy.ID)
	}
	if stored := client.Place.GetX(ctx, p.ID); stored.AreaKey != "dong da" {
		t.Errorf("area_key = %q", stored.AreaKey)
	}
}

func TestUpdateRejectsClearingTheName(t *testing.T) {
	// Arrange
	client := setup(t)
	p := createPlace(t, client, CreateInput{Name: "Bún chả"})
	var in UpdateInput
	_ = json.Unmarshal([]byte(`{"name":null}`), &in)

	// Act
	_, err := Update(context.Background(), client, 1, p.ID.String(), in, t0)

	// Assert
	var fields httpx.FieldErrors
	if !errors.As(err, &fields) || fields["name"] != "required" {
		t.Fatalf("err = %v", err)
	}
}

func TestBlacklistOpensOneEntryAndRestoreClosesIt(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	p := createPlace(t, client, CreateInput{Name: "Lẩu Thái"})
	if _, err := SetStatus(ctx, client, 1, p.ID.String(), StatusInput{Status: "been_there"}, t0); err != nil {
		t.Fatalf("set status: %v", err)
	}

	// Act
	blacklisted, errBlacklist := Blacklist(ctx, client, 2, p.ID.String(), BlacklistInput{Reason: ptr(" nước dùng nhạt ")}, t0.Add(time.Hour))
	_, errTwice := Blacklist(ctx, client, 1, p.ID.String(), BlacklistInput{}, t0.Add(2*time.Hour))
	restored, errRestore := RestoreFromBlacklist(ctx, client, 1, p.ID.String(), t0.Add(3*time.Hour))

	// Assert
	if errBlacklist != nil || errRestore != nil {
		t.Fatalf("errors: %v, %v", errBlacklist, errRestore)
	}
	if blacklisted.Status != "blacklisted" || blacklisted.Blacklist == nil ||
		blacklisted.Blacklist.By.ID != 2 || blacklisted.Blacklist.Reason != "nước dùng nhạt" {
		t.Errorf("blacklisted = %+v", blacklisted.Blacklist)
	}
	var conflict httpx.ConflictError
	if !errors.As(errTwice, &conflict) {
		t.Errorf("second blacklist err = %v", errTwice)
	}
	if restored.Status != "been_there" || restored.Blacklist != nil {
		t.Errorf("restored = %q %+v", restored.Status, restored.Blacklist)
	}
	entries := client.BlacklistEntry.Query().Where(blacklistentry.PlaceID(p.ID)).AllX(ctx)
	if len(entries) != 1 || entries[0].RestoredAt == nil || *entries[0].RestoredBy != 1 {
		t.Errorf("history = %+v", entries)
	}
}

func TestRemovedPlaceIsRestorableFor30DaysThenHidden(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	recent := createPlace(t, client, CreateInput{Name: "Mới xoá"})
	old := createPlace(t, client, CreateInput{Name: "Xoá lâu rồi"})
	now := t0.Add(40 * 24 * time.Hour)
	if err := Remove(ctx, client, 1, recent.ID.String(), now.Add(-time.Hour)); err != nil {
		t.Fatalf("remove: %v", err)
	}
	if err := Remove(ctx, client, 2, old.ID.String(), now.Add(-31*24*time.Hour)); err != nil {
		t.Fatalf("remove: %v", err)
	}

	// Act
	removed, errList := ListRemoved(ctx, client, now)
	restored, errRestore := RestoreRemoved(ctx, client, 1, recent.ID.String(), now)
	_, errOld := RestoreRemoved(ctx, client, 1, old.ID.String(), now)
	_, errGetOld := Get(ctx, client, old.ID.String(), now)

	// Assert
	if errList != nil || errRestore != nil {
		t.Fatalf("errors: %v, %v", errList, errRestore)
	}
	if len(removed) != 1 || removed[0].ID != recent.ID {
		t.Errorf("removed = %v", names(removed))
	}
	if restored.RemovedAt != nil || restored.Status != "want_to_try" {
		t.Errorf("restored = %+v", restored)
	}
	if !errors.Is(errOld, httpx.ErrNotFound) || !errors.Is(errGetOld, httpx.ErrNotFound) {
		t.Errorf("old place errors = %v, %v", errOld, errGetOld)
	}
	if client.Place.Query().Where(place.ID(old.ID)).ExistX(ctx) != true {
		t.Error("hidden place data must be kept")
	}
}
