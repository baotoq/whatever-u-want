package tiktoklink

import (
	_ "embed"
	"encoding/json"
	"regexp"
	"slices"
	"strings"
	"sync"
	"unicode"
	"unicode/utf8"

	"github.com/baotoq/whatever-u-want/internal/districts"
	"github.com/baotoq/whatever-u-want/internal/textkey"
)

const (
	maxName      = 120
	maxDishes    = 300
	foodCategory = "Food and Drink"
	pin          = "📍"
)

//go:embed words.json
var wordsJSON []byte

//go:embed dishes.json
var dishesJSON []byte

var hanoiDistricts = []string{
	"Ba Đình", "Hoàn Kiếm", "Hai Bà Trưng", "Đống Đa", "Tây Hồ", "Cầu Giấy",
	"Thanh Xuân", "Hoàng Mai", "Long Biên", "Hà Đông", "Nam Từ Liêm", "Bắc Từ Liêm",
}

type tagRule struct {
	words []phrase
	not   []phrase
}

type dish struct {
	name  string
	words phrase
	tags  []string
}

type districtRule struct {
	name     string
	prefixed []phrase
	bare     []phrase
}

type vocabulary struct {
	tags      map[string]tagRule
	dishes    []dish
	districts []districtRule
}

type findings struct {
	Name       string
	Dishes     []string
	Area       string
	AreasFound []string
	Tags       []string
}

var loadVocabulary = sync.OnceValue(func() vocabulary {
	v := vocabulary{tags: map[string]tagRule{}}

	var tags []struct {
		Tag   string   `json:"tag"`
		Words []string `json:"words"`
		Not   []string `json:"not"`
	}
	mustDecode(wordsJSON, &tags)
	for _, t := range tags {
		v.tags[textkey.Fold(t.Tag)] = tagRule{words: phrases(t.Words...), not: phrases(t.Not...)}
	}

	var dishes []struct {
		Name string   `json:"name"`
		Tags []string `json:"tags"`
	}
	mustDecode(dishesJSON, &dishes)
	for _, d := range dishes {
		v.dishes = append(v.dishes, dish{name: d.Name, words: newPhrase(d.Name), tags: d.Tags})
	}
	slices.SortStableFunc(v.dishes, func(a, b dish) int { return len(b.words) - len(a.words) })

	for _, name := range append(districts.Names(), hanoiDistricts...) {
		v.districts = append(v.districts, newDistrictRule(name))
	}
	return v
})

func mustDecode(raw []byte, out any) {
	if err := json.Unmarshal(raw, out); err != nil {
		panic("tiktoklink: bad embedded list: " + err.Error())
	}
}

func phrases(items ...string) []phrase {
	out := make([]phrase, len(items))
	for i, s := range items {
		out[i] = newPhrase(s)
	}
	return out
}

func newDistrictRule(name string) districtRule {
	if n, ok := strings.CutPrefix(name, "Quận "); ok {
		return districtRule{name: name, prefixed: phrases(name, "q "+n, "q"+n, "quan"+n, "district "+n)}
	}
	r := districtRule{
		name:     name,
		prefixed: phrases("quận "+name, "q "+name, "huyện "+name, name+" district"),
	}
	if name != "Hai Bà Trưng" {
		r.bare = phrases(name)
	}
	return r
}

var notDistrictAfter = phrases("phường", "p", "ward", "đường", "đ", "phố", "ngõ", "hẻm", "cầu", "chợ")

func (t text) follows(at int, options []phrase) bool {
	return at > 0 && !t.words[at].starts && slices.ContainsFunc(options, func(p phrase) bool {
		s, ok := t.matchAt(p, at-1)
		return ok && s.to == at
	})
}

func findDistricts(t text) []string {
	return districtsWhere(t, func(s span) bool { return !t.follows(s.from, notDistrictAfter) })
}

func districtsWhere(t text, bareCounts func(span) bool) []string {
	var found []string
	numbered := false
	for _, r := range loadVocabulary().districts {
		hit := slices.ContainsFunc(r.prefixed, func(p phrase) bool { return len(t.find(p)) > 0 })
		if !hit {
			hit = slices.ContainsFunc(r.bare, func(p phrase) bool {
				return slices.ContainsFunc(t.find(p), bareCounts)
			})
		}
		if hit {
			found = append(found, r.name)
			numbered = numbered || r.name == "Quận 2" || r.name == "Quận 9"
		}
	}
	if numbered {
		found = slices.DeleteFunc(found, func(name string) bool { return name == "Thủ Đức" })
	}
	return found
}

func findDishes(t text) []dish {
	var found []dish
	for i := 0; i < len(t.words); {
		next := i + 1
		for _, d := range loadVocabulary().dishes {
			if s, ok := t.matchAt(d.words, i); ok {
				if !slices.ContainsFunc(found, func(f dish) bool { return f.name == d.name }) {
					found = append(found, d)
				}
				next = s.to
				break
			}
		}
		i = next
	}
	return slices.DeleteFunc(slices.Clone(found), func(d dish) bool {
		return slices.ContainsFunc(found, func(other dish) bool {
			return other.name != d.name && strings.Contains(" "+other.name+" ", " "+d.name+" ")
		})
	})
}

func findTags(t text, dishes []dish, existing []string) []string {
	fromDish := map[string]bool{}
	for _, d := range dishes {
		for _, name := range d.tags {
			fromDish[textkey.Fold(name)] = true
		}
	}
	tags := []string{}
	for _, name := range existing {
		key := textkey.Fold(name)
		rule := loadVocabulary().tags[key]
		if fromDish[key] || t.mentions(append([]phrase{newPhrase(name)}, rule.words...), rule.not) {
			tags = append(tags, name)
		}
	}
	return tags
}

func (t text) mentions(words, not []phrase) bool {
	var excluded []span
	for _, p := range not {
		excluded = append(excluded, t.find(p)...)
	}
	for _, p := range words {
		for _, s := range t.find(p) {
			if !slices.ContainsFunc(excluded, func(e span) bool { return e.covers(s) }) {
				return true
			}
		}
	}
	return false
}

var (
	nameEnd     = regexp.MustCompile(`\s*[,|(#\n]|\s+[-–—]\s*|\s*[-–—]\s+|\s+(?:[Ss]ố\s+)?\d+[\p{L}\d/.–-]*\s+\p{L}`)
	addressWord = phrases("địa chỉ", "đc", "address", "add", "số", "đường", "hẻm", "ngõ", "quận", "phường", "tp", "thành phố", "khu", "chi nhánh", "cn", "cơ sở", "cs")
	cities      = map[string]bool{
		"sai gon": true, "saigon": true, "ha noi": true, "hanoi": true, "tphcm": true, "hcm": true,
		"ho chi minh": true, "ho chi minh city": true, "viet nam": true, "vietnam": true,
	}
)

func pinnedName(lines []string) string {
	name := ""
	for _, line := range lines {
		rest, ok := strings.CutPrefix(strings.TrimSpace(line), pin)
		if !ok {
			continue
		}
		candidate := cleanName(rest)
		if candidate == "" {
			continue
		}
		if name != "" && textkey.Fold(name) != textkey.Fold(candidate) {
			return ""
		}
		name = candidate
	}
	return name
}

func cleanName(s string) string {
	s = strings.TrimLeftFunc(s, func(r rune) bool { return !unicode.IsLetter(r) && !unicode.IsDigit(r) })
	if s == "" || unicode.IsDigit([]rune(s)[0]) {
		return ""
	}
	if loc := nameEnd.FindStringIndex(s); loc != nil {
		s = s[:loc[0]]
	}
	s = strings.TrimRight(strings.TrimSpace(s), ".:;!")
	t := newText(s)
	if len(t.words) == 0 || utf8.RuneCountInString(s) > maxName || cities[textkey.Fold(s)] {
		return ""
	}
	if slices.ContainsFunc(addressWord, func(p phrase) bool { _, ok := t.matchAt(p, 0); return ok }) {
		return ""
	}
	if isDistrict(s) {
		return ""
	}
	return s
}

func isDistrict(s string) bool {
	key := textkey.Fold(s)
	return slices.ContainsFunc(loadVocabulary().districts, func(r districtRule) bool { return textkey.Fold(r.name) == key })
}

func classify(c content, existingTags []string) findings {
	caption := newText(strings.Join(c.Lines, "\n"))
	dishes := findDishes(caption)
	f := findings{Tags: findTags(caption, dishes, existingTags)}

	length := 0
	for _, d := range dishes {
		n := utf8.RuneCountInString(d.name)
		if len(f.Dishes) > 0 {
			n += len(", ")
		}
		if length+n > maxDishes {
			break
		}
		length += n
		f.Dishes = append(f.Dishes, d.name)
	}

	f.Name = pinnedName(c.Lines)
	if f.Name == "" && c.Location.Category == foodCategory {
		if name := strings.TrimSpace(c.Location.Name); utf8.RuneCountInString(name) <= maxName {
			f.Name = name
		}
	}

	inCaption := findDistricts(caption)
	tagged := locationDistrict(c.Location)
	switch {
	case len(inCaption) == 1:
		f.Area = inCaption[0]
	case len(inCaption) == 0 || slices.Contains(inCaption, tagged):
		f.Area = tagged
	default:
		f.AreasFound = inCaption
	}
	return f
}

func locationDistrict(l location) string {
	found := findDistricts(newText(l.Address))
	if len(found) == 0 && l.Category != foodCategory {
		found = findDistricts(newText(l.Name))
	}
	if len(found) != 1 {
		return ""
	}
	return found[0]
}
