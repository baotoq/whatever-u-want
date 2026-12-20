package textkey

import "testing"

func TestFold(t *testing.T) {
	cases := []struct {
		name string
		in   string
		want string
	}{
		{"strips tone marks", "Phở", "pho"},
		{"maps d with stroke", "Đà Lạt", "da lat"},
		{"lower-cases and collapses spaces", "  Quận   1 ", "quan 1"},
		{"keeps emoji", "Bún 🍜", "bun 🍜"},
		{"handles every vowel family", "ăâêôơư ỨỪỬỮỰ", "aaeoou uuuuu"},
		{"empty stays empty", "   ", ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			// Arrange
			in := tc.in

			// Act
			got := Fold(in)

			// Assert
			if got != tc.want {
				t.Errorf("Fold(%q) = %q, want %q", in, got, tc.want)
			}
		})
	}
}
