package districts

import (
	"math"
	"testing"
)

func TestFromPlaceIDCountsOnlyInThePlacesOwnDistrict(t *testing.T) {
	tests := []struct {
		name, placeID, area string
		wantLat, wantLng    float64
		want                bool
	}{
		{"opera house", "0x31752f4649e7ca29:0x55f531b6120cae3b", "Quận 1", 10.7767, 106.7032, true},
		{"district written short", "0x31752f4649e7ca29:0x55f531b6120cae3b", "q.1", 10.7767, 106.7032, true},
		{"457/9A Hoà Hảo", "0x31752ee50aa77e73:0x9cbaae87d5226294", "quan 10", 10.7611, 106.6660, true},
		{"another district", "0x31752f4649e7ca29:0x55f531b6120cae3b", "Quận 7", 0, 0, false},
		{"district unknown", "0x31752f4649e7ca29:0x55f531b6120cae3b", "", 0, 0, false},
		{"cell 60 km away", "0x317573b7bc849237:0x30b123a171b8d97b", "Quận 10", 0, 0, false},
		{"no cell", "0x0:0x2", "Quận 1", 0, 0, false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Act
			lat, lng, ok := FromPlaceID(tt.placeID, tt.area)

			// Assert
			if ok != tt.want || math.Abs(lat-tt.wantLat) > 0.0002 || math.Abs(lng-tt.wantLng) > 0.0002 {
				t.Errorf("got %.4f, %.4f, %v; want %.4f, %.4f, %v", lat, lng, ok, tt.wantLat, tt.wantLng, tt.want)
			}
		})
	}
}
