package tiktoklink

import (
	"regexp"
	"slices"

	"github.com/baotoq/whatever-u-want/internal/textkey"
)

var webAddress = regexp.MustCompile(`https?://\S+`)

func FromPlace(parts, existingTags []string) (tags []string, district string) {
	hasTag := map[string]bool{}
	var districts []string
	for _, part := range parts {
		t := newText(webAddress.ReplaceAllString(part, "\n"))
		for _, name := range findTags(t, findDishes(t), existingTags) {
			hasTag[textkey.Fold(name)] = true
		}
		for _, name := range districtsWhere(t, t.standsAlone) {
			if !slices.Contains(districts, name) {
				districts = append(districts, name)
			}
		}
	}
	for _, name := range existingTags {
		if hasTag[textkey.Fold(name)] {
			tags = append(tags, name)
		}
	}
	if len(districts) == 1 {
		district = districts[0]
	}
	return tags, district
}

func (t text) standsAlone(s span) bool {
	return !t.words[s.from].hashtag &&
		(s.from == 0 || t.words[s.from].starts) &&
		(s.to == len(t.words) || t.words[s.to].starts)
}
