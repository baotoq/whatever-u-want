package mapslink

import (
	"net/url"
	"regexp"
	"strings"
)

var linkInText = regexp.MustCompile(`https?://[^\s<>"']+`)

var shortHosts = map[string]bool{
	"maps.app.goo.gl": true,
	"goo.gl":          true,
}

var googleHosts = map[string]bool{
	"www.google.com":    true,
	"google.com":        true,
	"www.google.com.vn": true,
	"google.com.vn":     true,
}

func Extract(text string) (string, bool) {
	for _, candidate := range linkInText.FindAllString(text, -1) {
		candidate = strings.TrimRight(candidate, ".,;:!?)]}")
		if u, err := url.Parse(candidate); err == nil && IsMapsURL(u) {
			return candidate, true
		}
	}
	return "", false
}

func IsMapsURL(u *url.URL) bool {
	if u.Scheme != "https" || u.User != nil || u.Port() != "" {
		return false
	}
	host := strings.ToLower(u.Hostname())
	switch {
	case host == "maps.app.goo.gl", host == "maps.google.com":
		return true
	case host == "goo.gl", googleHosts[host]:
		return u.Path == "/maps" || strings.HasPrefix(u.Path, "/maps/")
	}
	return false
}

func isShort(u *url.URL) bool {
	return shortHosts[strings.ToLower(u.Hostname())]
}
