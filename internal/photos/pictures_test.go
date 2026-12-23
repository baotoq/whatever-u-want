package photos

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestOnlyTikToksPictureHostIsFetched(t *testing.T) {
	tests := map[string]bool{
		"https://p16-common-sign.tiktokcdn.com/a.image?x=1": true,
		"http://p16-common-sign.tiktokcdn.com/a.image":      false,
		"https://tiktokcdn.com.evil.test/a":                 false,
		"https://eviltiktokcdn.com/a":                       false,
		"https://p16.tiktokcdn.com:8443/a":                  false,
		"https://p16.tiktokcdn.com@evil.test/a":             false,
		"":                                                  false,
	}
	for address, want := range tests {
		t.Run(address, func(t *testing.T) {
			// Act
			got := isCoverAddress(address)

			// Assert
			if got != want {
				t.Errorf("isCoverAddress = %v, want %v", got, want)
			}
		})
	}
}

func TestDownloadRefusesRedirectsAndLargeFiles(t *testing.T) {
	handlers := map[string]http.HandlerFunc{
		"redirect": func(w http.ResponseWriter, r *http.Request) {
			http.Redirect(w, r, "https://evil.test/", http.StatusFound)
		},
		"too large": func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write(make([]byte, maxCoverDownload+1)) },
		"not found": func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusNotFound) },
	}
	for name, handler := range handlers {
		t.Run(name, func(t *testing.T) {
			// Arrange
			srv := httptest.NewServer(handler)
			defer srv.Close()

			// Act
			_, err := download(context.Background(), coverClient, srv.URL)

			// Assert
			if err == nil {
				t.Error("download succeeded")
			}
		})
	}
}
