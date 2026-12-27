package tiktoklink

import (
	_ "embed"
	"slices"
	"sync"
)

//go:embed cravings.json
var cravingsJSON []byte

var loadCravings = sync.OnceValue(func() map[string]tagRule {
	var list []struct {
		Craving string   `json:"craving"`
		Words   []string `json:"words"`
		Not     []string `json:"not"`
	}
	mustDecode(cravingsJSON, &list)
	rules := map[string]tagRule{}
	for _, c := range list {
		rules[c.Craving] = tagRule{words: phrases(c.Words...), not: phrases(c.Not...)}
	}
	return rules
})

func IsCraving(craving string) bool {
	_, ok := loadCravings()[craving]
	return ok
}

func Satisfies(craving string, parts ...string) bool {
	rule := loadCravings()[craving]
	return slices.ContainsFunc(parts, func(part string) bool {
		return newText(webAddress.ReplaceAllString(part, "\n")).mentions(rule.words, rule.not)
	})
}
