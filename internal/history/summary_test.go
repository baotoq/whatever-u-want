package history

import (
	"reflect"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/google/uuid"
)

func TestSummarizeRanksPlacesAreasAndTags(t *testing.T) {
	// Arrange
	day := func(d int) time.Time { return time.Date(2026, 12, d, 5, 0, 0, 0, time.UTC) }
	pho, bun, com, oc, lau := uuid.New(), uuid.New(), uuid.New(), uuid.New(), uuid.New()
	spicy := summaryTag{Name: "Cay", Key: "cay"}
	noodles := summaryTag{Name: "Bún phở", Key: "bun pho"}
	rows := []summaryRow{
		{At: day(1), PartnerID: 1, PlaceID: pho, PlaceName: "Phở", PlaceKey: "pho", Area: "quan 1", AreaKey: "quan 1", Tags: []summaryTag{noodles}},
		{At: day(2), PartnerID: 1, PlaceID: pho, PlaceName: "Phở", PlaceKey: "pho", Area: "Quận 1", AreaKey: "quan 1", Tags: []summaryTag{noodles}},
		{At: day(3), PartnerID: 1, PlaceID: bun, PlaceName: "Bún", PlaceKey: "bun", Area: "Quận 1", AreaKey: "quan 1", Tags: []summaryTag{noodles, spicy}},
		{At: day(4), PartnerID: 1, PlaceID: bun, PlaceName: "Bún", PlaceKey: "bun", Area: "Quận 1", AreaKey: "quan 1", Tags: []summaryTag{noodles, spicy}},
		{At: day(5), PartnerID: 1, PlaceID: com, PlaceName: "Cơm", PlaceKey: "com", Area: "Bình Thạnh", AreaKey: "binh thanh"},
		{At: day(6), PartnerID: 1, PlaceID: oc, PlaceName: "Ốc", PlaceKey: "oc", Area: "Quận 4", AreaKey: "quan 4"},
		{At: day(7), PartnerID: 1, PlaceID: lau, PlaceName: "Lẩu", PlaceKey: "lau", Tags: []summaryTag{spicy}},
	}
	partners := []auth.Partner{{ID: 1, DisplayName: "Anh"}, {ID: 2, DisplayName: "Em"}}

	// Act
	got := summarize(rows, partners)

	// Assert
	if got.Total != 7 || got.Places != 5 {
		t.Errorf("total %d places %d, want 7 and 5", got.Total, got.Places)
	}
	wantPlaces := []Ranked{{ID: &bun, Name: "Bún", Count: 2}, {ID: &pho, Name: "Phở", Count: 2}, {ID: &com, Name: "Cơm", Count: 1}}
	if !reflect.DeepEqual(got.TopPlaces, wantPlaces) {
		t.Errorf("top places = %+v, want %+v", got.TopPlaces, wantPlaces)
	}
	wantAreas := []Ranked{{Name: "Quận 1", Count: 4}, {Name: "Bình Thạnh", Count: 1}, {Name: "Quận 4", Count: 1}}
	if !reflect.DeepEqual(got.TopAreas, wantAreas) {
		t.Errorf("top areas = %+v, want %+v", got.TopAreas, wantAreas)
	}
	wantTags := []Ranked{{Name: "Bún phở", Count: 4}, {Name: "Cay", Count: 3}}
	if !reflect.DeepEqual(got.TopTags, wantTags) {
		t.Errorf("top tags = %+v, want %+v", got.TopTags, wantTags)
	}
	wantPartners := []PartnerCount{{Partner: partners[0], Count: 7}, {Partner: partners[1], Count: 0}}
	if !reflect.DeepEqual(got.Partners, wantPartners) {
		t.Errorf("partners = %+v, want %+v", got.Partners, wantPartners)
	}
}
