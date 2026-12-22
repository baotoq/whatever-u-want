package tiktoklink

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"slices"
	"strings"
	"testing"
)

func page(detail string) string {
	return `<html><script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">{"__DEFAULT_SCOPE__":{` + detail + `}}</script></html>`
}

func TestReadReturnsCaptionLinesAndLocation(t *testing.T) {
	tests := []struct {
		name, body string
		wantLines  []string
	}{
		{
			"lines come from contents",
			page(`"webapp.video-detail":{"statusCode":0,"itemInfo":{"itemStruct":{"id":"1","desc":"Lẩu ngon 📍 Quán A","contents":[{"desc":"Lẩu ngon "},{"desc":"📍 Quán A"}],"poi":{"name":"Quán A","address":"Quận 1","category":"Food and Drink"}}}}`),
			[]string{"Lẩu ngon", "📍 Quán A"},
		},
		{
			"desc is used without contents",
			page(`"webapp.video-detail":{"statusCode":0,"itemInfo":{"itemStruct":{"id":"1","desc":"Lẩu ngon","poi":{"name":"Quán A","address":"Quận 1","category":"Food and Drink"}}}}`),
			[]string{"Lẩu ngon"},
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Arrange
			srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write([]byte(tt.body)) }))
			defer srv.Close()

			// Act
			got, err := NewPageReader().Read(context.Background(), srv.URL)

			// Assert
			if err != nil || !slices.Equal(got.Lines, tt.wantLines) {
				t.Errorf("lines = %q, %v; want %q", got.Lines, err, tt.wantLines)
			}
			if got.Location != (location{"Quán A", "Quận 1", "Food and Drink"}) {
				t.Errorf("location = %+v", got.Location)
			}
		})
	}
}

func TestReadRejectsPagesWithoutAPost(t *testing.T) {
	tests := []struct {
		name    string
		handler http.HandlerFunc
	}{
		{"deleted post", write(page(`"webapp.video-detail":{"statusCode":10204,"itemInfo":{}}`))},
		{"page without the post data", write(page(`"webapp.app-context":{}`))},
		{"challenge page", write("<html>Please wait...</html>")},
		{"too large", write(strings.Repeat("x", maxPageBytes+1))},
		{"redirect is not followed", func(w http.ResponseWriter, r *http.Request) { http.Redirect(w, r, "/login", http.StatusFound) }},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Arrange
			srv := httptest.NewServer(tt.handler)
			defer srv.Close()

			// Act
			_, err := NewPageReader().Read(context.Background(), srv.URL)

			// Assert
			if !errors.Is(err, errUnreadable) {
				t.Errorf("err = %v, want errUnreadable", err)
			}
		})
	}
}

func write(body string) http.HandlerFunc {
	return func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write([]byte(body)) }
}
