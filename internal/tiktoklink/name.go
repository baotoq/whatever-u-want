package tiktoklink

import (
	"regexp"
	"strings"
	"unicode"
	"unicode/utf8"
)

const (
	maxProvisionalName = 60
	unnamed            = "Quán từ TikTok"
)

var (
	hashtags    = regexp.MustCompile(`#[\p{L}\p{M}\p{N}_]+`)
	sentenceEnd = regexp.MustCompile(`[.!?…]+(\s|$)|📍`)
)

func provisionalName(lines, dishes []string) string {
	for _, line := range lines {
		line = hashtags.ReplaceAllString(line, "")
		line = strings.TrimLeftFunc(line, func(r rune) bool { return !unicode.IsLetter(r) && !unicode.IsDigit(r) })
		if end := sentenceEnd.FindStringIndex(line); end != nil {
			line = line[:end[0]]
		}
		if line = strings.Join(strings.Fields(line), " "); line != "" {
			return Shorten(line, maxProvisionalName)
		}
	}
	if len(dishes) > 0 {
		return "Quán " + dishes[0]
	}
	return unnamed
}

func FromName(name string, existingTags []string) (tags []string, dishes string) {
	f := classify(content{Lines: []string{name}}, existingTags)
	return f.Tags, strings.Join(f.Dishes, ", ")
}

func Shorten(s string, limit int) string {
	if utf8.RuneCountInString(s) <= limit {
		return s
	}
	return strings.TrimSpace(string([]rune(s)[:limit-1])) + "…"
}
