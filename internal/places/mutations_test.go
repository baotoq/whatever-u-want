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

func TestMapsPlaceIDFollowsTheMapsLink(t *testing.T) {
	const (
		shortLink = "https://maps.app.goo.gl/AbC123"
		sentID    = "0x31752f4649e7ca29:0x55f531b6120cae3b"
		fullLink  = "https://maps.google.com/?q=Pizza+4P%27s,+8+Th%E1%BB%A7+Khoa+Hu%C3%A2n&ftid=0x31752F1605CBDC09:0xF1C00D273532C3A6"
		linkID    = "0x31752f1605cbdc09:0xf1c00d273532c3a6"
	)
	tests := []struct {
		name   string
		create CreateInput
		patch  string
		want   string
	}{
		{"sent with a short link is stored", CreateInput{Name: "A", MapsURL: ptr(shortLink), MapsPlaceID: ptr(sentID)}, "", sentID},
		{"an ID inside a full link wins over the sent one", CreateInput{Name: "A", MapsURL: ptr(fullLink), MapsPlaceID: ptr(sentID)}, "", linkID},
		{"no link means no ID", CreateInput{Name: "A", MapsPlaceID: ptr(sentID)}, "", ""},
		{"changing the link without an ID clears it", CreateInput{Name: "A", MapsURL: ptr(shortLink), MapsPlaceID: ptr(sentID)}, `{"mapsUrl":"https://maps.app.goo.gl/Other"}`, ""},
		{"editing other fields keeps it", CreateInput{Name: "A", MapsURL: ptr(shortLink), MapsPlaceID: ptr(sentID)}, `{"name":"B","mapsUrl":"https://maps.app.goo.gl/AbC123"}`, sentID},
		{"a new ID can be sent with the same link", CreateInput{Name: "A", MapsURL: ptr(shortLink)}, `{"mapsPlaceId":"0xAB:0xCD"}`, "0xab:0xcd"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Arrange
			client := setup(t)
			ctx := context.Background()

			// Act
			p := createPlace(t, client, tt.create)
			if tt.patch != "" {
				var in UpdateInput
				if err := json.Unmarshal([]byte(tt.patch), &in); err != nil {
					t.Fatalf("decode: %v", err)
				}
				if _, err := Update(ctx, client, 1, p.ID.String(), in, t0); err != nil {
					t.Fatalf("update: %v", err)
				}
			}

			// Assert
			if got := client.Place.GetX(ctx, p.ID).MapsPlaceID; got != tt.want {
				t.Errorf("maps_place_id = %q, want %q", got, tt.want)
			}
		})
	}
}

func TestCreateRejectsAnInvalidMapsPlaceID(t *testing.T) {
	// Arrange
	client := setup(t)

	// Act
	_, err := Create(context.Background(), client, 1, CreateInput{Name: "A", MapsURL: ptr("https://maps.app.goo.gl/x"), MapsPlaceID: ptr("not-an-id")}, t0)

	// Assert
	var fields httpx.FieldErrors
	if !errors.As(err, &fields) || fields["mapsPlaceId"] != "invalid" {
		t.Errorf("err = %v, want mapsPlaceId invalid", err)
	}
}

func TestRegularMarkSurvivesBlacklistingButCannotChangeMeanwhile(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := createPlace(t, client, CreateInput{Name: "Phở"}).ID.String()

	// Act
	marked, err1 := SetRegular(ctx, client, 2, id, true, t0)
	_, err2 := Blacklist(ctx, client, 1, id, BlacklistInput{}, t0)
	_, refused := SetRegular(ctx, client, 1, id, false, t0)
	restored, err3 := RestoreFromBlacklist(ctx, client, 1, id, t0)
	unmarked, err4 := SetRegular(ctx, client, 1, id, false, t0)

	// Assert
	if err := errors.Join(err1, err2, err3, err4); err != nil {
		t.Fatal(err)
	}
	var conflict httpx.ConflictError
	if !errors.As(refused, &conflict) {
		t.Errorf("changing a blacklisted place = %v, want a conflict", refused)
	}
	if !marked.Regular || !restored.Regular || unmarked.Regular {
		t.Errorf("regular = %v, %v after restoring, %v after unmarking", marked.Regular, restored.Regular, unmarked.Regular)
	}
}

func TestARegularIsAPlaceTheyHaveBeenTo(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := createPlace(t, client, CreateInput{Name: "Phở"}).ID.String()

	// Act
	marked, err1 := SetRegular(ctx, client, 1, id, true, t0)
	again, err2 := SetStatus(ctx, client, 1, id, StatusInput{Status: "been_there"}, t0)
	unmarked, err3 := SetRegular(ctx, client, 1, id, false, t0)
	_, err4 := SetRegular(ctx, client, 1, id, true, t0)
	wanted, err5 := SetStatus(ctx, client, 1, id, StatusInput{Status: "want_to_try"}, t0)

	// Assert
	if err := errors.Join(err1, err2, err3, err4, err5); err != nil {
		t.Fatal(err)
	}
	for _, c := range []struct {
		step    string
		got     *Place
		status  place.Status
		regular bool
	}{
		{"marked as a regular", marked, place.StatusBeenThere, true},
		{"marked as been there", again, place.StatusBeenThere, true},
		{"no longer a regular", unmarked, place.StatusBeenThere, false},
		{"back to want to try", wanted, place.StatusWantToTry, false},
	} {
		if string(c.got.Status) != string(c.status) || c.got.Regular != c.regular {
			t.Errorf("%s: status %s, regular %v; want %s, %v", c.step, c.got.Status, c.got.Regular, c.status, c.regular)
		}
	}
}
