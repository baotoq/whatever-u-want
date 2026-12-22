package mapslink

import (
	"context"
	"errors"
	"slices"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
	"github.com/baotoq/whatever-u-want/internal/quota"
	"github.com/google/uuid"
)

var t0 = time.Date(2026, 12, 20, 10, 0, 0, 0, time.UTC)

const (
	opera      = "0x31752f4649e7ca29:0x55f531b6120cae3b"
	fullQuan1  = "https://www.google.com/maps/place/Qu%C3%A1n+%C4%82n+Ngon/@10.7,106.6,15z/data=!4m6!3m5!1s" + opera + "!8m2!3d10.777928!4d106.701664"
	iphoneLink = "https://maps.google.com/?q=Ph%E1%BB%9F+Ph%C3%BA+H%E1%BB%AFu,+S%E1%BB%91+56+%C4%90.+s%E1%BB%91+882,+Ph%C6%B0%E1%BB%9Dng+Ph%C3%BA+H%E1%BB%AFu,+Th%E1%BB%A7+%C4%90%E1%BB%A9c,+Th%C3%A0nh+ph%E1%BB%91+H%E1%BB%93+Ch%C3%AD+Minh&ftid=0x3175278b9e3cb063:0x5710e58fb5db0df5"
	hanoiLink  = "https://maps.google.com/?q=1428+Specialty+Coffee,+11+P.+H%C3%A0ng+Khay,+Tr%C3%A0ng+Ti%E1%BB%81n,+H%C3%A0+N%E1%BB%99i&ftid=0x3135ab001d28fe65:0x3f1169c8c4adb83e"
)

type fakeResolver struct {
	final string
	calls int
}

func (f *fakeResolver) Resolve(context.Context, string) (string, error) {
	f.calls++
	return f.final, nil
}

type fakeGeocoder struct {
	lat, lng float64
	found    bool
	queries  [][]string
}

func (f *fakeGeocoder) Search(_ context.Context, address []string) (float64, float64, bool, error) {
	f.queries = append(f.queries, address)
	return f.lat, f.lng, f.found, nil
}

func setup(t *testing.T) *ent.Client {
	t.Helper()
	client := dbtest.New(t)
	ctx := context.Background()
	for id, name := range map[int]string{1: "Anh", 2: "Em"} {
		if err := client.Partner.Create().SetID(id).SetDisplayName(name).SetPasscodeHash("unused").Exec(ctx); err != nil {
			t.Fatalf("create partner %d: %v", id, err)
		}
	}
	return client
}

func ptr[T any](v T) *T { return &v }

func TestLookupFillsNameAndAreaWithoutTheNetworkForFullLinks(t *testing.T) {
	// Arrange
	client := setup(t)
	if _, err := places.Create(context.Background(), client, 1, places.CreateInput{Name: "Cơm tấm", Area: ptr("quan 1")}, t0); err != nil {
		t.Fatalf("create: %v", err)
	}
	resolver, geocoder := &fakeResolver{}, &fakeGeocoder{}
	deps := Deps{Resolver: resolver, Geocoder: geocoder}

	// Act
	res, err := Lookup(context.Background(), client, deps, 1, "Quán Ăn Ngon\n"+fullQuan1, nil, t0)

	// Assert
	if err != nil {
		t.Fatalf("Lookup: %v", err)
	}
	if res.Name == nil || *res.Name != "Quán Ăn Ngon" {
		t.Errorf("name = %v", res.Name)
	}
	if res.Area == nil || *res.Area != "quan 1" {
		t.Errorf("area = %v, want the existing spelling %q", res.Area, "quan 1")
	}
	if res.Link == nil || *res.Link != fullQuan1 || res.MapsPlaceID == nil || *res.MapsPlaceID != opera {
		t.Errorf("link %v id %v", res.Link, res.MapsPlaceID)
	}
	if resolver.calls != 0 || len(geocoder.queries) != 0 {
		t.Errorf("network used: %d resolves, %d geocodes", resolver.calls, len(geocoder.queries))
	}
	if n := client.LookupQuota.Query().CountX(context.Background()); n != 0 {
		t.Errorf("quota rows = %d, want none charged", n)
	}
}

func TestLookupUsesTheGeocoderOnlyForCoveredAddressesWithoutADistrict(t *testing.T) {
	tests := []struct {
		name        string
		final       string
		found       bool
		wantArea    *string
		wantReason  *string
		wantQueries int
	}{
		{"Thủ Đức address is geocoded into Quận 9", iphoneLink, true, ptr("Quận 9"), nil, 1},
		{"Thủ Đức address the geocoder cannot place stays empty", iphoneLink, false, nil, nil, 1},
		{"Hà Nội is outside the covered area and never geocoded", hanoiLink, true, nil, ptr(ReasonOutsideArea), 0},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Arrange
			client := setup(t)
			geocoder := &fakeGeocoder{lat: 10.7930, lng: 106.8020, found: tt.found}
			deps := Deps{Resolver: &fakeResolver{final: tt.final}, Geocoder: geocoder}

			// Act
			res, err := Lookup(context.Background(), client, deps, 1, "https://maps.app.goo.gl/AbC123?g_st=ic", nil, t0)

			// Assert
			if err != nil {
				t.Fatalf("Lookup: %v", err)
			}
			if !equalPtr(res.Area, tt.wantArea) || !equalPtr(res.Reason, tt.wantReason) {
				t.Errorf("area %v reason %v, want %v %v", deref(res.Area), deref(res.Reason), deref(tt.wantArea), deref(tt.wantReason))
			}
			if len(geocoder.queries) != tt.wantQueries {
				t.Errorf("geocoder called %d times, want %d", len(geocoder.queries), tt.wantQueries)
			}
			if res.Name == nil {
				t.Errorf("name missing")
			}
		})
	}
}

type stuckGeocoder struct{}

func (stuckGeocoder) Search(ctx context.Context, _ []string) (float64, float64, bool, error) {
	<-ctx.Done()
	return 0, 0, false, ctx.Err()
}

func TestLookupReturnsTheNameWhenTheGeocoderRunsOutOfTime(t *testing.T) {
	// Arrange
	client := setup(t)
	deps := Deps{Resolver: &fakeResolver{final: iphoneLink}, Geocoder: stuckGeocoder{}}

	// Act
	res, err := Lookup(context.Background(), client, deps, 1, "https://maps.app.goo.gl/AbC123", nil, t0)

	// Assert
	if err != nil {
		t.Fatalf("Lookup: %v", err)
	}
	if res.Name == nil || *res.Name != "Phở Phú Hữu" || res.Area != nil || res.MapsPlaceID == nil {
		t.Errorf("name %v area %v id %v, want the name and ID without an area", deref(res.Name), deref(res.Area), deref(res.MapsPlaceID))
	}
}

func TestLookupQuotaAllowsThirtyOutsideLookupsAnHour(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	deps := Deps{Resolver: &fakeResolver{final: hanoiLink}, Geocoder: &fakeGeocoder{}}
	for i := range quota.PerWindow {
		if _, err := Lookup(ctx, client, deps, 1, "https://maps.app.goo.gl/x", nil, t0.Add(time.Duration(i)*time.Minute)); err != nil {
			t.Fatalf("lookup %d: %v", i+1, err)
		}
	}

	// Act
	_, refused := Lookup(ctx, client, deps, 1, "https://maps.app.goo.gl/x", nil, t0.Add(40*time.Minute))
	_, otherPartner := Lookup(ctx, client, deps, 2, "https://maps.app.goo.gl/x", nil, t0.Add(40*time.Minute))
	_, free := Lookup(ctx, client, deps, 1, fullQuan1, nil, t0.Add(40*time.Minute))
	_, afterWindow := Lookup(ctx, client, deps, 1, "https://maps.app.goo.gl/x", nil, t0.Add(time.Hour))

	// Assert
	var exceeded quota.ExceededError
	if !errors.As(refused, &exceeded) || !exceeded.RetryAt.Equal(t0.Add(time.Hour)) {
		t.Errorf("31st lookup err = %v, want ExceededError retrying at %v", refused, t0.Add(time.Hour))
	}
	if otherPartner != nil || free != nil || afterWindow != nil {
		t.Errorf("other partner %v, local parse %v, after window %v; want all allowed", otherPartner, free, afterWindow)
	}
}

func TestLookupReportsPlacesWithTheSameMapsPlace(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	add := func(name string) uuid.UUID {
		p, err := places.Create(ctx, client, 1, places.CreateInput{Name: name, MapsURL: ptr(fullQuan1)}, t0)
		if err != nil {
			t.Fatalf("create %s: %v", name, err)
		}
		return p.ID
	}
	active := add("Active")
	blacklisted := add("Chê")
	if _, err := places.Blacklist(ctx, client, 2, blacklisted.String(), places.BlacklistInput{Reason: ptr("đông quá")}, t0); err != nil {
		t.Fatalf("blacklist: %v", err)
	}
	recent := add("Vừa xoá")
	client.Place.UpdateOneID(recent).SetRemovedAt(t0.Add(-10 * 24 * time.Hour)).SetRemovedBy(1).ExecX(ctx)
	old := add("Xoá lâu rồi")
	client.Place.UpdateOneID(old).SetRemovedAt(t0.Add(-31 * 24 * time.Hour)).SetRemovedBy(1).ExecX(ctx)
	editing := add("Đang sửa")
	deps := Deps{Resolver: &fakeResolver{}, Geocoder: &fakeGeocoder{}}

	// Act
	res, err := Lookup(ctx, client, deps, 1, fullQuan1, &editing, t0)

	// Assert
	if err != nil {
		t.Fatalf("Lookup: %v", err)
	}
	var ids []uuid.UUID
	for _, m := range res.Matches {
		ids = append(ids, m.ID)
		if m.ID == blacklisted && (m.Blacklist == nil || m.Blacklist.By.DisplayName != "Em" || m.Blacklist.Reason != "đông quá") {
			t.Errorf("blacklisted match = %+v", m)
		}
		if m.ID == recent && m.RemovedAt == nil {
			t.Errorf("recently removed match has no removedAt")
		}
	}
	for _, want := range []uuid.UUID{active, blacklisted, recent} {
		if !slices.Contains(ids, want) {
			t.Errorf("missing match %s", want)
		}
	}
	if slices.Contains(ids, old) || slices.Contains(ids, editing) {
		t.Errorf("matches %v include the old removed place or the place being edited", ids)
	}
}

func equalPtr(a, b *string) bool {
	return (a == nil && b == nil) || (a != nil && b != nil && *a == *b)
}

func deref(s *string) string {
	if s == nil {
		return "<nil>"
	}
	return *s
}
