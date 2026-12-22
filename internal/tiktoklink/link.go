package tiktoklink

import (
	"net/url"
	"regexp"
	"strings"
)

var (
	linkInText = regexp.MustCompile(`https?://[^\s<>"']+`)
	postPath   = regexp.MustCompile(`^/@([\w.]*)/(video|photo)/(\d{1,20})/?$`)
	shortPath  = regexp.MustCompile(`^/t/\w+/?$`)
)

type post struct {
	User string
	Kind string
	ID   string
}

func (p post) link() string {
	return "https://www.tiktok.com/@" + p.User + "/" + p.Kind + "/" + p.ID
}

func (p post) pageURL() string {
	user := p.User
	if user == "" {
		user = "_"
	}
	return "https://www.tiktok.com/@" + user + "/video/" + p.ID
}

func extract(text string) (string, bool) {
	for _, candidate := range linkInText.FindAllString(text, -1) {
		candidate = strings.TrimRight(candidate, ".,;:!?)]}")
		if u, err := url.Parse(candidate); err == nil && isTikTok(u) {
			return candidate, true
		}
	}
	return "", false
}

func isTikTok(u *url.URL) bool {
	if u.Scheme != "https" || u.User != nil || u.Port() != "" {
		return false
	}
	switch strings.ToLower(u.Hostname()) {
	case "tiktok.com", "www.tiktok.com", "m.tiktok.com", "vt.tiktok.com", "vm.tiktok.com":
		return true
	}
	return false
}

func isShort(u *url.URL) bool {
	switch strings.ToLower(u.Hostname()) {
	case "vt.tiktok.com", "vm.tiktok.com":
		return true
	}
	return shortPath.MatchString(u.Path)
}

func parsePost(link string) (post, bool) {
	u, err := url.Parse(link)
	if err != nil || !isTikTok(u) || isShort(u) {
		return post{}, false
	}
	m := postPath.FindStringSubmatch(u.Path)
	if m == nil {
		return post{}, false
	}
	return post{User: m[1], Kind: m[2], ID: m[3]}, true
}
