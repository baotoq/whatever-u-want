package tiktoklink

import (
	"strings"
	"testing"
	"unicode/utf8"
)

func TestProvisionalNameComesFromTheCaption(t *testing.T) {
	tests := []struct {
		name   string
		lines  []string
		dishes []string
		want   string
	}{
		{"first sentence", []string{"🔥 Quán lẩu này ngon lắm! Đi ngay #reviewanngon"}, nil, "Quán lẩu này ngon lắm"},
		{"line with only hashtags is skipped", []string{"#saigon #food", "Bún bò O Chín"}, nil, "Bún bò O Chín"},
		{"dish when there is no text", []string{"#bunbo 🔥"}, []string{"bún bò"}, "Quán bún bò"},
		{"nothing at all", []string{"🔥"}, nil, unnamed},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Act
			got := provisionalName(tt.lines, tt.dishes)

			// Assert
			if got != tt.want {
				t.Errorf("name = %q, want %q", got, tt.want)
			}
		})
	}

	// Act
	long := provisionalName([]string{strings.Repeat("ngon quá ", 30)}, nil)

	// Assert
	if n := utf8.RuneCountInString(long); n > maxProvisionalName {
		t.Errorf("name has %d characters, want at most %d", n, maxProvisionalName)
	}
}
