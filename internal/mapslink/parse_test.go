package mapslink

import (
	"slices"
	"testing"
)

func TestParseReadsEveryLinkShapeGoogleRedirectsTo(t *testing.T) {
	tests := []struct {
		name    string
		url     string
		want    Target
		isPlace bool
	}{
		{
			name:    "browser share: name in path, point from !3d!4d not from the @ viewport",
			url:     "https://www.google.com/maps/place/V%C4%90QG+%C4%90%E1%BB%A9c/@11.4984892,105.3011247,7z/data=!4m6!3m5!1s0x317573b7bc849237:0x30b123a171b8d97b!8m2!3d10.7610463!4d106.6654911!16s%2Fg%2F11y3kl1w_1?entry=tts",
			want:    Target{Name: "VĐQG Đức", HasPoint: true, Lat: 10.7610463, Lng: 106.6654911, PlaceID: "0x317573b7bc849237:0x30b123a171b8d97b"},
			isPlace: true,
		},
		{
			name: "iPhone share: name and address in q, place ID in ftid",
			url:  "https://maps.google.com/?q=Nh%C3%A0+h%C3%A1t+Th%C3%A0nh+ph%E1%BB%91+H%E1%BB%93+Ch%C3%AD+Minh,+07+C%C3%B4ng+tr%C6%B0%E1%BB%9Dng+Lam+S%C6%A1n,+S%C3%A0i+G%C3%B2n,+H%E1%BB%93+Ch%C3%AD+Minh+700000&ftid=0x31752f4649e7ca29:0x55f531b6120cae3b&entry=gps&g_st=ic",
			want: Target{
				Name:    "Nhà hát Thành phố Hồ Chí Minh",
				Address: []string{"07 Công trường Lam Sơn", "Sài Gòn", "Hồ Chí Minh 700000"},
				PlaceID: "0x31752f4649e7ca29:0x55f531b6120cae3b",
			},
			isPlace: true,
		},
		{
			name: "Android share: name and address in the path, place ID in data",
			url:  "https://www.google.com/maps/place/Ny'ah+Ph%C3%BA+%C4%90%E1%BB%8Bnh,+58A+Tr%C6%B0%C6%A1ng+%C4%90%C3%ACnh+H%E1%BB%99i,+Ph%C6%B0%E1%BB%9Dng+16,+Qu%E1%BA%ADn+8,+H%E1%BB%93+Ch%C3%AD+Minh+70000/data=!4m2!3m1!1s0x31752d245af3cb69:0xc646053e0e270c59!18m1!1e1?entry=gps",
			want: Target{
				Name:    "Ny'ah Phú Định",
				Address: []string{"58A Trương Đình Hội", "Phường 16", "Quận 8", "Hồ Chí Minh 70000"},
				PlaceID: "0x31752d245af3cb69:0xc646053e0e270c59",
			},
			isPlace: true,
		},
		{
			name:    "dropped pin as a search",
			url:     "https://www.google.com/maps/search/10.777928,+106.701664?entry=tts",
			want:    Target{HasPoint: true, Lat: 10.777928, Lng: 106.701664},
			isPlace: true,
		},
		{
			name:    "dropped pin as q",
			url:     "https://maps.google.com/?q=10.7768,106.7032&entry=gps",
			want:    Target{HasPoint: true, Lat: 10.7768, Lng: 106.7032},
			isPlace: true,
		},
		{
			name: "a slash in a hẻm address stays in the name",
			url:  "https://www.google.com/maps/place/457%2F9A+Ho%C3%A0+H%E1%BA%A3o,+Ph%C6%B0%E1%BB%9Dng+5,+Qu%E1%BA%ADn+10,+H%E1%BB%93+Ch%C3%AD+Minh,+Vi%E1%BB%87t+Nam/@10.7610782,106.664817,19z/data=!3m1!4b1!4m6!3m5!1s0x31752ee50aa77e73:0x9cbaae87d5226294!8m2!3d10.7610769!4d106.6648",
			want: Target{
				Name:     "457/9A Hoà Hảo",
				Address:  []string{"Phường 5", "Quận 10", "Hồ Chí Minh", "Việt Nam"},
				HasPoint: true, Lat: 10.7610769, Lng: 106.6648,
				PlaceID: "0x31752ee50aa77e73:0x9cbaae87d5226294",
			},
			isPlace: true,
		},
		{
			name: "Android share with a slash in the address keeps the whole address",
			url:  "https://www.google.com/maps/place/C%C6%A1m+T%E1%BA%A5m,+64%2F11+L%C3%AA+H%E1%BB%93ng+Phong,+Ph%C6%B0%E1%BB%9Dng+2,+Qu%E1%BA%ADn+5,+H%E1%BB%93+Ch%C3%AD+Minh/data=!4m2!3m1!1s0x1:0x2",
			want: Target{
				Name:    "Cơm Tấm",
				Address: []string{"64/11 Lê Hồng Phong", "Phường 2", "Quận 5", "Hồ Chí Minh"},
				PlaceID: "0x1:0x2",
			},
			isPlace: true,
		},
		{
			name:    "a dropped pin in degrees has no name",
			url:     "https://www.google.com/maps/place/10%C2%B046'40.5%22N+106%C2%B042'06.0%22E/@10.7779,106.7016,17z/data=!3m1!4b1!4m4!3m3!8m2!3d10.777928!4d106.701664",
			want:    Target{HasPoint: true, Lat: 10.777928, Lng: 106.701664},
			isPlace: true,
		},
		{
			name:    "Street View is not a place",
			url:     "https://www.google.com/maps/@16.636192,106.779664,3a,19.9y,194.60h,95.45t/data=!3m5!1e1!3m3!1sOlURPDp7EV4NPo69bOrhFg!2e0",
			want:    Target{},
			isPlace: false,
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Arrange
			url := tt.url

			// Act
			got := Parse(url)

			// Assert
			if got.Name != tt.want.Name || !slices.Equal(got.Address, tt.want.Address) || got.PlaceID != tt.want.PlaceID {
				t.Errorf("got name %q address %q id %q, want %q %q %q", got.Name, got.Address, got.PlaceID, tt.want.Name, tt.want.Address, tt.want.PlaceID)
			}
			if got.HasPoint != tt.want.HasPoint || got.Lat != tt.want.Lat || got.Lng != tt.want.Lng {
				t.Errorf("got point %v %v,%v, want %v %v,%v", got.HasPoint, got.Lat, got.Lng, tt.want.HasPoint, tt.want.Lat, tt.want.Lng)
			}
			if got.IsPlace() != tt.isPlace {
				t.Errorf("IsPlace = %v, want %v", got.IsPlace(), tt.isPlace)
			}
		})
	}
}

func TestExtractKeepsOnlyAGoogleMapsLink(t *testing.T) {
	tests := []struct {
		text string
		want string
	}{
		{"Pizza 4P's Bến Thành\nhttps://maps.app.goo.gl/AbC123?g_st=ic", "https://maps.app.goo.gl/AbC123?g_st=ic"},
		{"xem nè (https://maps.app.goo.gl/AbC123).", "https://maps.app.goo.gl/AbC123"},
		{"https://www.tiktok.com/@a/video/1 rồi https://www.google.com/maps/place/X", "https://www.google.com/maps/place/X"},
		{"https://www.google.com.vn/maps/place/X", "https://www.google.com.vn/maps/place/X"},
		{"https://www.tiktok.com/@quan/video/123", ""},
		{"https://www.google.com/search?q=maps", ""},
		{"http://maps.app.goo.gl/AbC123", ""},
		{"https://maps.app.goo.gl.evil.example/AbC123", ""},
	}
	for _, tt := range tests {
		t.Run(tt.text, func(t *testing.T) {
			// Arrange
			text := tt.text

			// Act
			got, ok := Extract(text)

			// Assert
			if got != tt.want || ok != (tt.want != "") {
				t.Errorf("Extract = %q, %v; want %q", got, ok, tt.want)
			}
		})
	}
}
