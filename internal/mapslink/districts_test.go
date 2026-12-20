package mapslink

import "testing"

func TestByPointFindsThePreReformDistrict(t *testing.T) {
	tests := []struct {
		name     string
		lat, lng float64
		want     string
	}{
		{"Vincom Đồng Khởi", 10.777928, 106.701664, "Quận 1"},
		{"Thảo Điền", 10.8030, 106.7350, "Quận 2"},
		{"Landmark 81", 10.7950, 106.7218, "Bình Thạnh"},
		{"Chợ Đà Lạt", 11.9425, 108.4370, "Đà Lạt"},
		{"Vũng Tàu", 10.3460, 107.0843, ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Arrange
			lat, lng := tt.lat, tt.lng

			// Act
			got, ok := ByPoint(lat, lng)

			// Assert
			if got != tt.want || ok != (tt.want != "") {
				t.Errorf("ByPoint = %q, %v; want %q", got, ok, tt.want)
			}
		})
	}
}

func TestByAddressMatchesDistrictNamesButNotAmbiguousOnes(t *testing.T) {
	tests := []struct {
		address []string
		want    string
	}{
		{[]string{"16 Nguyễn An Ninh", "Phường Bến Thành", "Quận 1", "Thành phố Hồ Chí Minh"}, "Quận 1"},
		{[]string{"12 Lê Lợi", "Q.1", "TP.HCM"}, "Quận 1"},
		{[]string{"12 Le Loi", "District 1", "Ho Chi Minh City"}, "Quận 1"},
		{[]string{"84 Bùi Đình Tuý", "Phường 24", "Quận Bình Thạnh", "Hồ Chí Minh"}, "Bình Thạnh"},
		{[]string{"2 Hà Huy Tập", "Phường 3", "Thành phố Đà Lạt", "Lâm Đồng 700000"}, "Đà Lạt"},
		{[]string{"1 Đường số 2", "Phường Bình Thạnh", "Thành phố Hồ Chí Minh"}, ""},
		{[]string{"Số 56 Đ. số 882", "Phường Phú Hữu", "Thủ Đức", "Thành phố Hồ Chí Minh"}, ""},
		{[]string{"07 Công trường Lam Sơn", "Sài Gòn", "Hồ Chí Minh 700000"}, ""},
	}
	for _, tt := range tests {
		t.Run(tt.address[0], func(t *testing.T) {
			// Arrange
			address := tt.address

			// Act
			got, ok := ByAddress(address)

			// Assert
			if got != tt.want || ok != (tt.want != "") {
				t.Errorf("ByAddress = %q, %v; want %q", got, ok, tt.want)
			}
		})
	}
}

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
