package mapslink

import "testing"

func TestGeocodeQueriesStopBeforeCityLevel(t *testing.T) {
	tests := []struct {
		name    string
		address []string
		want    []string
	}{
		{"street, ward, district, city: retry without the street", []string{"Số 56 Đ. số 882", "Phường Phú Hữu", "Thủ Đức", "Thành phố Hồ Chí Minh 700000", "Vietnam"},
			[]string{"Số 56 Đ. số 882, Phường Phú Hữu, Thủ Đức, Thành phố Hồ Chí Minh 700000", "Phường Phú Hữu, Thủ Đức, Thành phố Hồ Chí Minh 700000"}},
		{"street, ward, city: no retry", []string{"07 Công trường Lam Sơn", "Sài Gòn", "Hồ Chí Minh 700000", "越南"},
			[]string{"07 Công trường Lam Sơn, Sài Gòn, Hồ Chí Minh 700000"}},
		{"a single segment is not sent", []string{"HUFLIT"}, nil},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Arrange
			segments := withoutCountry(tt.address)

			// Act
			got := geocodeQueries(segments)

			// Assert
			if len(got) != len(tt.want) {
				t.Fatalf("queries = %q, want %q", got, tt.want)
			}
			for i := range got {
				if got[i] != tt.want[i] {
					t.Errorf("query %d = %q, want %q", i, got[i], tt.want[i])
				}
			}
		})
	}
}
