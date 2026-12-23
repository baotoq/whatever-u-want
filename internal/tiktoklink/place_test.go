package tiktoklink

import (
	"slices"
	"testing"
)

func TestFromPlaceReadsTagsAndOneDistrict(t *testing.T) {
	existing := []string{"cay", "lẩu", "việt"}
	tests := []struct {
		name     string
		parts    []string
		tags     []string
		district string
	}{
		{"name and address in the note", []string{"Lẩu Bò Cô Ba", "", "12 Lê Lợi, Quận 1"}, []string{"lẩu"}, "Quận 1"},
		{"short district", []string{"Cô Ba", "", "ở q.10 nha"}, nil, "Quận 10"},
		{"district between commas", []string{"Cô Ba", "", "12 Phan Văn Trị, Gò Vấp, đông lắm"}, nil, "Gò Vấp"},
		{"dish named after a town", []string{"Bánh tráng nướng Đà Lạt", "", ""}, []string{"việt"}, ""},
		{"two districts", []string{"Cô Ba Quận 1", "", "có thêm chi nhánh quận 3"}, nil, ""},
		{"not spicy", []string{"Cô Ba", "", "món này không cay"}, nil, ""},
		{"words inside a link", []string{"Cô Ba", "", "https://www.tiktok.com/lau/quan-1"}, nil, ""},
		{"tags from different parts", []string{"Lẩu Cô Ba", "phở bò", "cay xé lưỡi"}, []string{"cay", "lẩu", "việt"}, ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Act
			tags, district := FromPlace(tt.parts, existing)

			// Assert
			if !slices.Equal(tags, tt.tags) || district != tt.district {
				t.Errorf("got %q, %q; want %q, %q", tags, district, tt.tags, tt.district)
			}
		})
	}
}
