package quickadd

import (
	"slices"

	"github.com/baotoq/whatever-u-want/internal/textkey"
)

// What a link rarely says about a place, the kinds of place first.
var commonTags = []string{"cà phê", "đồ ngọt", "ăn vặt", "nhậu", "vỉa hè", "rẻ", "hẹn hò"}

var commonShopTags = []string{"quần áo", "giày dép", "mỹ phẩm", "quà", "đồ Tết", "chợ", "trung tâm thương mại"}

// suggest leaves out tags the couple deleted, because a suggestion must not bring one back.
func suggest(offered, existing, chosen []string) []string {
	out := []string{}
	for _, common := range offered {
		same := func(name string) bool { return textkey.Fold(name) == textkey.Fold(common) }
		if i := slices.IndexFunc(existing, same); i >= 0 && !slices.ContainsFunc(chosen, same) {
			out = append(out, existing[i])
		}
	}
	return out
}
