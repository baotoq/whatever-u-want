package places

import (
	"context"
	"net/url"
	"slices"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/place"
)

func seedForList(t *testing.T) *ent.Client {
	t.Helper()
	client := setup(t)
	ctx := context.Background()
	seed := []struct {
		in     CreateInput
		status place.Status
	}{
		{CreateInput{Name: "Phở Thìn", Dishes: ptr("phở tái"), Area: ptr("Quận 1"), PriceBand: ptr("under_100k"), Tags: []string{"việt", "rẻ"}}, place.StatusWantToTry},
		{CreateInput{Name: "Lẩu Thái", Dishes: ptr("lẩu cay"), Area: ptr("quan 1 "), PriceBand: ptr("from_200k_to_500k"), Tags: []string{"lẩu", "cay"}}, place.StatusBeenThere},
		{CreateInput{Name: "Bún bò", Dishes: ptr("bún bò Huế, phở cuốn"), Area: ptr("Bình Thạnh"), Tags: []string{"việt"}}, place.StatusWantToTry},
		{CreateInput{Name: "100% Ốc", Area: ptr("Quận 4"), PriceBand: ptr("under_100k"), Tags: []string{"rẻ"}}, place.StatusWantToTry},
		{CreateInput{Name: "Quán chê", Area: ptr("Quận 1"), Tags: []string{"việt", "rẻ"}}, place.StatusBlacklisted},
		{CreateInput{Name: "Phở đã xoá", Area: ptr("Quận 1")}, place.StatusWantToTry},
	}
	for i, s := range seed {
		p, err := Create(ctx, client, 1, s.in, t0.Add(time.Duration(i)*time.Minute))
		if err != nil {
			t.Fatalf("seed %q: %v", s.in.Name, err)
		}
		client.Place.UpdateOneID(p.ID).SetStatus(s.status).ExecX(ctx)
	}
	client.Place.Update().Where(place.NameIn("Lẩu Thái", "Quán chê", "Phở đã xoá")).SetRegular(true).ExecX(ctx)
	client.Place.Update().Where(place.Name("Phở đã xoá")).SetRemovedAt(t0).SetRemovedBy(1).ExecX(ctx)
	return client
}

func names(items []Place) []string {
	out := make([]string, 0, len(items))
	for _, p := range items {
		out = append(out, p.Name)
	}
	return out
}

func TestListFilters(t *testing.T) {
	client := seedForList(t)
	ctx := context.Background()

	cases := []struct {
		name  string
		query string
		want  []string
	}{
		{"default hides blacklisted and removed, newest first", "", []string{"100% Ốc", "Bún bò", "Lẩu Thái", "Phở Thìn"}},
		{"status", "status=been_there", []string{"Lẩu Thái"}},
		{"all tags must match", "tag=Việt&tag=re", []string{"Phở Thìn"}},
		{"area folded", "area=QUẬN+1", []string{"Lẩu Thái", "Phở Thìn"}},
		{"price bands", "price=under_100k&price=from_200k_to_500k", []string{"100% Ốc", "Lẩu Thái", "Phở Thìn"}},
		{"search name and dishes without diacritics", "q=PHO", []string{"Bún bò", "Phở Thìn"}},
		{"percent is literal", "q=100%25", []string{"100% Ốc"}},
		{"underscore is literal", "q=ph_", nil},
		{"regulars", "regular=true", []string{"Lẩu Thái"}},
		{"regulars or another status", "regular=true&status=want_to_try", []string{"100% Ốc", "Bún bò", "Lẩu Thái", "Phở Thìn"}},
		{"regulars with another filter", "regular=true&area=quan+4", nil},
		{"a blacklisted place is no regular", "regular=true&includeBlacklisted=true", []string{"Lẩu Thái"}},
		{"blacklisted on request", "includeBlacklisted=true&area=quan+1", []string{"Quán chê", "Lẩu Thái", "Phở Thìn"}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			// Arrange
			values, _ := url.ParseQuery(tc.query)
			filter, err := ParseFilter(values)
			if err != nil {
				t.Fatalf("parse %q: %v", tc.query, err)
			}

			// Act
			got, err := List(ctx, client, filter)

			// Assert
			if err != nil {
				t.Fatalf("list: %v", err)
			}
			if !slices.Equal(names(got), tc.want) {
				t.Errorf("got %v, want %v", names(got), tc.want)
			}
		})
	}
}

func TestListPricesOver500k(t *testing.T) {
	client := setup(t)
	ctx := context.Background()

	// Arrange
	for i, band := range []string{"from_200k_to_500k", "from_500k_to_1m", "from_1m_to_2m", "over_2m", "over_500k"} {
		if _, err := Create(ctx, client, 1, CreateInput{Name: band, PriceBand: &band}, t0.Add(time.Duration(i)*time.Minute)); err != nil {
			t.Fatalf("seed %q: %v", band, err)
		}
	}

	cases := []struct {
		query string
		want  []string
	}{
		{"price=from_200k_to_500k", []string{"from_200k_to_500k"}},
		{"price=from_500k_to_1m", []string{"over_500k", "from_500k_to_1m"}},
		{"price=from_1m_to_2m&price=over_2m", []string{"over_500k", "over_2m", "from_1m_to_2m"}},
	}
	for _, tc := range cases {
		t.Run(tc.query, func(t *testing.T) {
			values, _ := url.ParseQuery(tc.query)
			filter, err := ParseFilter(values)
			if err != nil {
				t.Fatalf("parse: %v", err)
			}

			// Act
			got, err := List(ctx, client, filter)

			// Assert
			if err != nil {
				t.Fatalf("list: %v", err)
			}
			if !slices.Equal(names(got), tc.want) {
				t.Errorf("got %v, want %v", names(got), tc.want)
			}
		})
	}
}

func TestParseFilterRejectsBadValues(t *testing.T) {
	// Arrange
	values := url.Values{"status": {"maybe"}, "price": {"free"}, "includeBlacklisted": {"yes"}}

	// Act
	_, err := ParseFilter(values)

	// Assert
	if err == nil {
		t.Fatal("expected validation error")
	}
}
