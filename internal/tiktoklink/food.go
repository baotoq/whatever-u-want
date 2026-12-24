package tiktoklink

import (
	"slices"
	"strings"
)

var (
	kindTags = []string{"lẩu", "nướng", "nhật", "hàn", "chay", "cà phê"}
	bases    = []string{
		"bánh canh", "bánh cuốn", "bánh mì", "hủ tiếu", "mì ý",
		"bún", "cháo", "cơm", "miến", "mì", "phở", "xôi",
	}
	basePhrases = phrases(bases...)

	lunchFood = []string{
		"bánh canh", "bánh cuốn", "bánh mì", "bánh ướt", "bò né", "bún", "cháo", "cơm", "hủ tiếu", "miến", "mì", "phở", "xôi",
	}
	dinnerFood = []string{"beefsteak", "bít tết", "hải sản", "lẩu", "nướng", "ốc", "steak"}
)

type Food struct {
	Kinds  []string
	Lunch  bool
	Dinner bool
}

func FoodOf(parts ...string) Food {
	var f Food
	add := func(kind string) {
		if slices.Contains(f.Kinds, kind) {
			return
		}
		f.Kinds = append(f.Kinds, kind)
		f.Lunch = f.Lunch || slices.Contains(lunchFood, kind)
		f.Dinner = f.Dinner || slices.Contains(dinnerFood, kind)
	}
	for _, part := range parts {
		t := newText(webAddress.ReplaceAllString(part, "\n"))
		dishes := findDishes(t)
		for _, kind := range findTags(t, dishes, kindTags) {
			add(kind)
		}
		for _, kind := range t.findBases() {
			add(kind)
		}
		for _, d := range dishes {
			if !d.hasOtherKind() {
				add(d.name)
			}
		}
	}
	return f
}

func (t text) findBases() []string {
	var found []string
	for i := 0; i < len(t.words); {
		next := i + 1
		for b, p := range basePhrases {
			if s, ok := t.matchAt(p, i); ok {
				found = append(found, bases[b])
				next = s.to
				break
			}
		}
		i = next
	}
	return found
}

func (d dish) hasOtherKind() bool {
	return slices.ContainsFunc(d.tags, func(tag string) bool { return slices.Contains(kindTags, tag) }) ||
		slices.ContainsFunc(bases, func(base string) bool { return strings.HasPrefix(d.name+" ", base+" ") })
}
