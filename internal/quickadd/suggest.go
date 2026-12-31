package quickadd

import (
	"slices"

	"github.com/baotoq/whatever-u-want/internal/textkey"
)

// What a link rarely says about a place, the kinds of place first.
var commonTags = []string{"cà phê", "đồ ngọt", "ăn vặt", "nhậu", "vỉa hè", "rẻ", "hẹn hò"}

// suggest leaves out tags the couple deleted, because a suggestion must not bring one back.
func suggest(existing, chosen []string) []string {
	out := []string{}
	for _, common := range commonTags {
		same := func(name string) bool { return textkey.Fold(name) == textkey.Fold(common) }
		if i := slices.IndexFunc(existing, same); i >= 0 && !slices.ContainsFunc(chosen, same) {
			out = append(out, existing[i])
		}
	}
	return out
}
