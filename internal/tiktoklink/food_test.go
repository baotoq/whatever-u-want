package tiktoklink

import (
	"slices"
	"testing"
)

func TestOnlyDrinksOrSweets(t *testing.T) {
	tests := []struct {
		name  string
		parts []string
		want  bool
	}{
		{"a café by its name", []string{"The Coffee House", ""}, true},
		{"a café by its tag", []string{"Cộng", "", "cà phê", "hẹn hò", "view đẹp"}, true},
		{"sweets", []string{"Chè Hiển Khánh", "chè, sữa chua"}, true},
		{"named by the word for dessert", []string{"Tiệm Nhà Mây", "tráng miệng"}, true},
		{"sweets by their tag", []string{"Tiệm Nhà Mây", "", "đồ ngọt"}, true},
		{"a Thai place with sweets", []string{"Cô Ba", "", "thái", "đồ ngọt"}, false},
		{"noodle soup with sweets", []string{"Cô Ba", "", "món nước", "đồ ngọt"}, false},
		{"a café with lunch", []string{"Cà phê Cơm Nhà", "cơm tấm, cà phê muối"}, false},
		{"a café with Vietnamese food", []string{"Cà phê Vườn", "", "cà phê", "việt"}, false},
		{"hotpot with dessert", []string{"Lẩu Cô Ba", "lẩu bò, tráng miệng"}, false},
		{"nothing known", []string{"Cô Ba", ""}, false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Act
			got := FoodOf(tt.parts...).Treat

			// Assert
			if got != tt.want {
				t.Errorf("FoodOf(%q).Treat = %v", tt.parts, got)
			}
		})
	}
}

func TestFoodOf(t *testing.T) {
	tests := []struct {
		name          string
		parts         []string
		kinds         []string
		lunch, dinner bool
	}{
		{"a tag alone", []string{"Cô Ba", "", "lẩu"}, []string{"lẩu"}, false, true},
		{"different noodle soups share their base", []string{"Bún Bò Cô Ba", "bún riêu"}, []string{"bún"}, true, false},
		{"a base that is no dish by itself", []string{"Phở Thìn", ""}, []string{"phở"}, true, false},
		{"bread is not noodles", []string{"Bánh mì Huynh Hoa", ""}, []string{"bánh mì"}, true, false},
		{"pasta is not noodles either", []string{"Pizza 4P's", "pizza, mì ý"}, []string{"mì ý", "pizza"}, false, false},
		{"a cuisine from its dishes", []string{"Sushi Hokkaido", "sashimi"}, []string{"nhật"}, false, false},
		{"grill and rice suit both", []string{"Cơm tấm Ba Ghiền", "sườn nướng"}, []string{"cơm", "nướng"}, true, true},
		{"seafood", []string{"Ốc Đào", ""}, []string{"ốc"}, false, true},
		{"tags that name no food", []string{"Nhà hàng Cô Ba", "", "việt", "hẹn hò", "rẻ", "cay", "view đẹp"}, nil, false, false},
		{"a birthday is not Japanese", []string{"Cô Ba", "đặt tiệc sinh nhật"}, nil, false, false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Act
			got := FoodOf(tt.parts...)

			// Assert
			slices.Sort(got.Kinds)
			if !slices.Equal(got.Kinds, tt.kinds) || got.Lunch != tt.lunch || got.Dinner != tt.dinner {
				t.Errorf("got %q, lunch %v, dinner %v; want %q, %v, %v", got.Kinds, got.Lunch, got.Dinner, tt.kinds, tt.lunch, tt.dinner)
			}
		})
	}
}
