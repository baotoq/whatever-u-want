package tiktoklink

import (
	"regexp"
	"slices"
	"strings"
	"unicode"

	"github.com/baotoq/whatever-u-want/internal/textkey"
	"golang.org/x/text/unicode/norm"
)

var tokenPattern = regexp.MustCompile(`#[\p{L}\p{M}\p{N}_]+|[\p{L}\p{M}\p{N}]+`)

const phraseBreaks = ",;:|()!?/…\n"

var (
	unaccentedSafe = map[string]bool{"lau": true, "nuong": true}
	hashtagSafe    = map[string]bool{"lau": true, "nuong": true, "pho": true}
)

type word struct {
	folded  string
	marks   string
	hashtag bool
	starts  bool
}

type text struct {
	words    []word
	accented bool
}

type span struct{ from, to int }

func (s span) covers(o span) bool { return s.from <= o.from && o.to <= s.to }

func newWord(s string) word {
	var marks []rune
	for _, r := range norm.NFD.String(s) {
		switch {
		case unicode.Is(unicode.Mn, r):
			marks = append(marks, r)
		case r == 'đ' || r == 'Đ':
			marks = append(marks, 'đ')
		}
	}
	slices.Sort(marks)
	return word{folded: textkey.Fold(s), marks: string(marks)}
}

func newText(s string) text {
	var t text
	prev := 0
	for _, loc := range tokenPattern.FindAllStringIndex(s, -1) {
		raw := s[loc[0]:loc[1]]
		w := newWord(strings.ReplaceAll(strings.TrimPrefix(raw, "#"), "_", ""))
		w.hashtag = raw[0] == '#'
		w.starts = strings.ContainsAny(s[prev:loc[0]], phraseBreaks)
		if !w.hashtag && w.marks != "" {
			t.accented = true
		}
		t.words = append(t.words, w)
		prev = loc[1]
	}
	return t
}

type phrase []word

func newPhrase(s string) phrase { return newText(s).words }

func (p phrase) joined() word {
	var j word
	var marks []rune
	for _, w := range p {
		j.folded += w.folded
		marks = append(marks, []rune(w.marks)...)
	}
	slices.Sort(marks)
	j.marks = string(marks)
	return j
}

func (t text) matchAt(p phrase, i int) (span, bool) {
	if len(p) == 0 {
		return span{}, false
	}
	if t.words[i].hashtag {
		j, w := p.joined(), t.words[i]
		same := w.folded == j.folded &&
			(w.marks == j.marks || w.marks == "" && (len(p) > 1 || hashtagSafe[j.folded]))
		return span{i, i + 1}, same
	}
	if i+len(p) > len(t.words) {
		return span{}, false
	}
	for k, want := range p {
		got := t.words[i+k]
		if got.hashtag || k > 0 && got.starts || got.folded != want.folded {
			return span{}, false
		}
		if got.marks == want.marks {
			continue
		}
		if t.accented || len(p) == 1 && !unaccentedSafe[want.folded] {
			return span{}, false
		}
	}
	return span{i, i + len(p)}, true
}

func (t text) find(p phrase) []span {
	var spans []span
	for i := range t.words {
		if s, ok := t.matchAt(p, i); ok {
			spans = append(spans, s)
		}
	}
	return spans
}
