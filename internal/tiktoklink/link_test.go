package tiktoklink

import (
	"net/url"
	"testing"
)

func TestExtractFindsOnlyRealTikTokLinks(t *testing.T) {
	tests := []struct {
		name, text, want string
	}{
		{"inside share text", "Xem nè https://vt.tiktok.com/ZSabc123/ ngon lắm", "https://vt.tiktok.com/ZSabc123/"},
		{"after another link", "https://maps.app.goo.gl/x https://www.tiktok.com/@a/video/1.", "https://www.tiktok.com/@a/video/1"},
		{"look-alike host", "https://tiktok.com.evil.test/@a/video/1", ""},
		{"host in user info", "https://www.tiktok.com@evil.test/@a/video/1", ""},
		{"plain http", "http://www.tiktok.com/@a/video/1", ""},
		{"port", "https://www.tiktok.com:8443/@a/video/1", ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Act
			got, ok := extract(tt.text)

			// Assert
			if got != tt.want || ok != (tt.want != "") {
				t.Errorf("extract = %q, %v; want %q", got, ok, tt.want)
			}
		})
	}
}

func TestLinksAreSortedIntoPostsShortLinksAndOtherPages(t *testing.T) {
	tests := []struct {
		link      string
		wantShort bool
		wantLink  string
	}{
		{"https://www.tiktok.com/@quan.an_ngon/video/7573678209410108680?_r=1&_t=x", false, "https://www.tiktok.com/@quan.an_ngon/video/7573678209410108680"},
		{"https://m.tiktok.com/@a/photo/7573678209410108680", false, "https://www.tiktok.com/@a/photo/7573678209410108680"},
		{"https://www.tiktok.com/@/video/7573678209410108680", false, "https://www.tiktok.com/@/video/7573678209410108680"},
		{"https://vm.tiktok.com/ZMabc/", true, ""},
		{"https://www.tiktok.com/t/ZTabc/", true, ""},
		{"https://www.tiktok.com/@a", false, ""},
		{"https://www.tiktok.com/tag/lau", false, ""},
		{"https://www.tiktok.com/music/x-123", false, ""},
	}
	for _, tt := range tests {
		t.Run(tt.link, func(t *testing.T) {
			// Arrange
			u, _ := url.Parse(tt.link)

			// Act
			p, isPost := parsePost(tt.link)

			// Assert
			if isShort(u) != tt.wantShort || isPost != (tt.wantLink != "") {
				t.Fatalf("short %v post %v", isShort(u), isPost)
			}
			if isPost && p.link() != tt.wantLink {
				t.Errorf("link = %q, want %q", p.link(), tt.wantLink)
			}
		})
	}
}
