package tiktoklink

import (
	"slices"
	"testing"
)

func TestSatisfies(t *testing.T) {
	tests := []struct {
		name  string
		parts []string
		want  []string
	}{
		{"a noodle soup by the name", []string{"Phở Thìn", ""}, []string{"soup"}},
		{"noodles without broth", []string{"Cô Ba", "bún đậu mắm tôm, hủ tiếu khô, mì xào"}, nil},
		{"grilled pork noodles are dry", []string{"Bún chả Hương Liên", "bún thịt nướng"}, nil},
		{"fish cake noodles are a soup though they start like a dry dish", []string{"Bún chả cá Nha Trang", ""}, []string{"soup"}},
		{"bread is not noodles", []string{"Bánh mì Huynh Hoa", ""}, []string{"light"}},
		{"hotpot by its tag", []string{"Cô Ba", "", "lẩu"}, []string{"hearty", "soup"}},
		{"rice with grilled ribs", []string{"Cơm tấm Ba Ghiền", "sườn nướng"}, []string{"grill", "hearty", "rice"}},
		{"grilled rice paper is a snack", []string{"Cô Ba", "bánh tráng nướng"}, []string{"light"}},
		{"spicy by its tag", []string{"Cô Ba", "", "cay"}, []string{"spicy"}},
		{"not spicy", []string{"Cô Ba", "gà không cay"}, nil},
		{"sweets", []string{"Chè Hiển Khánh", ""}, []string{"sweet"}},
		{"seafood on the grill", []string{"Ốc Đào", "mực nướng"}, []string{"grill", "hearty", "seafood"}},
		{"shrimp paste is not seafood", []string{"Cô Ba", "bún đậu mắm tôm"}, nil},
		{"a cuisine by its tag", []string{"Cô Ba", "", "nhật"}, []string{"japanese"}},
		{"a birthday is not Japanese", []string{"Cô Ba", "đặt tiệc sinh nhật"}, nil},
		{"a street name is not Korean", []string{"Cô Ba Hàn Thuyên", ""}, nil},
		{"Korean rice", []string{"Cô Ba", "bibimbap"}, []string{"korean", "rice"}},
		{"vegetarian by its tag", []string{"Cô Ba", "", "chay"}, []string{"vegetarian"}},
		{"a café", []string{"The Coffee House", ""}, []string{"coffee"}},
		{"ready-made food tags", []string{"Cô Ba", "", "hải sản", "ăn vặt", "trà sữa"}, []string{"hearty", "light", "seafood", "sweet"}},
		{"noodle soup by its tag", []string{"Cô Ba", "", "món nước"}, []string{"soup"}},
		{"healthy food by its tag", []string{"Cô Ba", "", "healthy"}, []string{"light"}},
		{"popular food tags", []string{"Cô Ba", "", "cơm", "mì cay", "gà rán", "pizza", "ốc"}, []string{"hearty", "rice", "seafood", "soup", "spicy"}},
		{"ready-made tags about the place", []string{"Cô Ba", "", "nhậu", "ăn sáng", "ăn khuya", "view đẹp", "yên tĩnh", "máy lạnh", "ngoài trời", "vỉa hè", "sang trọng", "gia đình", "nhóm đông", "dễ đậu xe"}, nil},
		{"nothing known", []string{"Cô Ba", ""}, nil},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Act
			var got []string
			for craving := range loadCravings() {
				if Satisfies(craving, tt.parts...) {
					got = append(got, craving)
				}
			}

			// Assert
			slices.Sort(got)
			if !slices.Equal(got, tt.want) {
				t.Errorf("got %q, want %q", got, tt.want)
			}
		})
	}
}
