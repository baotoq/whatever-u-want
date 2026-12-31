package tiktoklink

import (
	"slices"
	"strings"
	"testing"
)

var starterTags = []string{"cay", "lẩu", "nướng", "nhật", "hàn", "việt", "chay", "cà phê", "rẻ", "hẹn hò"}

func classifyCaption(caption string, l location) findings {
	return classify(content{Lines: strings.Split(caption, "\n"), Location: l}, starterTags)
}

func TestTagsNeedTheRightAccents(t *testing.T) {
	tests := []struct {
		caption string
		want    []string
	}{
		{"Quán ngon nhất Sài Gòn, bán chạy lắm, số lượng hạn chế", nil},
		{"Tiệc sinh nhật chủ nhật này", nil},
		{"Ăn dưới gốc cây, re trai la toi", nil},
		{"Món này không cay đâu", nil},
		{"Người Việt mình thích ăn ở Việt Nam", nil},
		{"Best spicy hotpot in District 1", []string{"cay", "lẩu"}},
		{"Đồ Nhật giá rẻ cho cặp đôi", []string{"nhật", "rẻ", "hẹn hò"}},
		{"quan lau nay ngon nhat", []string{"lẩu"}},
		{"Đi ăn thôi #lau #nhat #caphe", []string{"lẩu", "cà phê"}},
		{"CAFE chay yên tĩnh", []string{"chay", "cà phê"}},
	}
	for _, tt := range tests {
		t.Run(tt.caption, func(t *testing.T) {
			// Act
			got := classifyCaption(tt.caption, location{}).Tags

			// Assert
			if !slices.Equal(got, tt.want) && len(got)+len(tt.want) > 0 {
				t.Errorf("tags = %q, want %q", got, tt.want)
			}
		})
	}
}

func TestMoreTagsFromCaptions(t *testing.T) {
	more := []string{"thái", "trung hoa", "món âu", "hải sản", "buffet", "ăn vặt", "đồ ngọt", "trà sữa", "nhậu", "ăn sáng", "ăn khuya", "view đẹp", "yên tĩnh", "máy lạnh", "ngoài trời", "vỉa hè", "sang trọng", "gia đình", "nhóm đông", "dễ đậu xe"}
	tests := []struct {
		caption string
		want    []string
	}{
		{"Quán ở Phạm Hồng Thái, chè Thái siêu ngon", []string{"đồ ngọt"}},
		{"Món Thái chuẩn vị, tom yum chua cay", []string{"thái"}},
		{"Dimsum nóng hổi, quán có máy lạnh", []string{"trung hoa", "máy lạnh"}},
		{"Quán không có máy lạnh, không có chỗ đậu xe", nil},
		{"Video này triệu view rồi", nil},
		{"Rooftop view sông, hợp tụ tập", []string{"view đẹp", "nhóm đông"}},
		{"bo bia ngot", []string{"ăn vặt"}},
		{"Quán nhậu vỉa hè, ốc tươi, mở tới khuya", []string{"hải sản", "nhậu", "ăn khuya", "vỉa hè"}},
	}
	for _, tt := range tests {
		t.Run(tt.caption, func(t *testing.T) {
			// Act
			got := classify(content{Lines: []string{tt.caption}}, more).Tags

			// Assert
			if !slices.Equal(got, tt.want) && len(got)+len(tt.want) > 0 {
				t.Errorf("tags = %q, want %q", got, tt.want)
			}
		})
	}
}

func TestPopularTagsFromCaptions(t *testing.T) {
	popular := []string{"cơm", "món nước", "mì cay", "bánh mì", "gà rán", "pizza", "ốc", "healthy"}
	tests := []struct {
		caption string
		want    []string
	}{
		{"Cơm tấm sườn bì chả", []string{"cơm"}},
		{"Mọi người ăn cơm chưa?", nil},
		{"Xem thêm ở www.quanngon.com", nil},
		{"Phở bò tái nạm nóng hổi", []string{"món nước"}},
		{"Bún chả cá Nha Trang", []string{"món nước"}},
		{"Bún đậu mắm tôm, phở cuốn, bún chả Hà Nội", nil},
		{"Mì cay 7 cấp độ", []string{"mì cay"}},
		{"Bánh mì heo quay giòn rụm", []string{"bánh mì"}},
		{"Best banh mi in Saigon", []string{"bánh mì"}},
		{"Gà chiên giòn sốt phô mai", []string{"gà rán"}},
		{"Crispy fried chicken", []string{"gà rán"}},
		{"Pizza đế mỏng nướng củi", []string{"pizza"}},
		{"Ốc hương rang muối", []string{"ốc"}},
		{"Kem ốc quế 10k", nil},
		{"Bún ốc Hà Nội", []string{"món nước"}},
		{"Món óc heo chưng", nil},
		{"Quán eat clean, có poke bowl", []string{"healthy"}},
		{"Ngon nhưng không healthy chút nào", nil},
		{"Đi ăn thôi #comtam #banhmi #garan", []string{"bánh mì", "gà rán"}},
	}
	for _, tt := range tests {
		t.Run(tt.caption, func(t *testing.T) {
			// Act
			got := classify(content{Lines: []string{tt.caption}}, popular).Tags

			// Assert
			if !slices.Equal(got, tt.want) && len(got)+len(tt.want) > 0 {
				t.Errorf("tags = %q, want %q", got, tt.want)
			}
		})
	}
}

func TestOnlyExistingTagsAreSelected(t *testing.T) {
	// Arrange
	c := content{Lines: []string{"Lẩu cay ăn vỉa hè #reviewanngon"}}

	// Act
	got := classify(c, []string{"Vỉa hè", "cay"}).Tags

	// Assert
	if !slices.Equal(got, []string{"Vỉa hè", "cay"}) {
		t.Errorf("tags = %q", got)
	}
}

func TestDishesKeepCaptionOrderAndTheMostSpecificName(t *testing.T) {
	tests := []struct {
		caption string
		want    []string
	}{
		{"Lẩu ngon: có lẩu bò, vịt nướng và lẩu bò thêm", []string{"lẩu bò", "vịt nướng"}},
		{"Đi ăn thôi #bunbo #phothìn", []string{"bún bò"}},
		{"Hôm nay trời đẹp", nil},
	}
	for _, tt := range tests {
		t.Run(tt.caption, func(t *testing.T) {
			// Act
			got := classifyCaption(tt.caption, location{}).Dishes

			// Assert
			if !slices.Equal(got, tt.want) {
				t.Errorf("dishes = %q, want %q", got, tt.want)
			}
		})
	}
}

func TestAreaNeedsOneDistrict(t *testing.T) {
	inDistrict3 := location{Name: "Hotpot", Address: "40 Võ Văn Tần, Ward 6, District 3, Ho Chi Minh, Vietnam", Category: foodCategory}
	tests := []struct {
		name, caption string
		location      location
		want          string
		wantFound     []string
	}{
		{"short form", "Ăn ở Q.1 nha", location{}, "Quận 1", nil},
		{"no space", "Ăn ở Q10 nha", location{}, "Quận 10", nil},
		{"hashtag", "Ăn đi #quan1", location{}, "Quận 1", nil},
		{"name without accents", "an o binh thanh", location{}, "Bình Thạnh", nil},
		{"district of Hanoi", "Quán ở Hoàn Kiếm", location{}, "Hoàn Kiếm", nil},
		{"ward is not a district", "Quán ở phường Bình Thạnh", location{}, "", nil},
		{"street in Đà Lạt", "Phở Anh Hai - Hai Bà Trưng, Đà Lạt", location{}, "Đà Lạt", nil},
		{"Hai Bà Trưng with its prefix", "Quán ở quận Hai Bà Trưng", location{}, "Hai Bà Trưng", nil},
		{"Quận 2 inside Thủ Đức", "Quận 2, TP Thủ Đức", location{}, "Quận 2", nil},
		{"several", "Q1 và Q3 đều có", location{}, "", []string{"Quận 1", "Quận 3"}},
		{"several, tagged location decides", "Q1 và Q3 đều có", inDistrict3, "Quận 3", nil},
		{"caption wins over the tagged location", "Quán ở Q1", inDistrict3, "Quận 1", nil},
		{"only the tagged location", "Ngon lắm", inDistrict3, "Quận 3", nil},
		{"tagged district", "Ngon lắm", location{Name: "District 1", Address: "Ho Chi Minh City, Vietnam"}, "Quận 1", nil},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Act
			got := classifyCaption(tt.caption, tt.location)

			// Assert
			if got.Area != tt.want || !slices.Equal(got.AreasFound, tt.wantFound) {
				t.Errorf("area %q found %q, want %q %q", got.Area, got.AreasFound, tt.want, tt.wantFound)
			}
		})
	}
}

func TestNameComesFromAPinLineOrATaggedFoodPlace(t *testing.T) {
	food := location{Name: "Kuai Jie Zhao Hotpot", Category: foodCategory}
	tests := []struct {
		name, caption string
		location      location
		want          string
	}{
		{"dash before the address", "Ngon\n📍 Lẩu Bò Cô Ba - 12 Lê Văn Sỹ, Q3", location{}, "Lẩu Bò Cô Ba"},
		{"en dash", "📍 Lẩu Bò Tí Chuột – 1–3 Cao Bá Nhạ, Q1", location{}, "Lẩu Bò Tí Chuột"},
		{"house number without a separator", "📍 Bún Chả Hà 15a Phan Đình Phùng", location{}, "Bún Chả Hà"},
		{"number in the name", "📍Phở 24", location{}, "Phở 24"},
		{"address only", "📍92 Nguyễn Đình Chiểu", location{}, ""},
		{"labelled address", "📍 Địa chỉ: 12 Lê Lợi", location{}, ""},
		{"district only", "📍 Quận 1", location{}, ""},
		{"city only", "📍 Sài Gòn", location{}, ""},
		{"pin in the middle of a sentence", "ngon lắm nha 📍 quán sữa", location{}, ""},
		{"several places", "📍 Quán A - Q1\n📍 Quán B - Q3", location{}, ""},
		{"no pin", "Lẩu Bò Cô Ba ngon", location{}, ""},
		{"tagged food place fills the gap", "Lẩu ngon", food, "Kuai Jie Zhao Hotpot"},
		{"pin wins over the tagged place", "📍 Lẩu Cô Ba, Q3", food, "Lẩu Cô Ba"},
		{"tagged city", "Lẩu ngon", location{Name: "Thành phố Đà Lạt"}, ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Act
			got := classifyCaption(tt.caption, tt.location).Name

			// Assert
			if got != tt.want {
				t.Errorf("name = %q, want %q", got, tt.want)
			}
		})
	}
}
