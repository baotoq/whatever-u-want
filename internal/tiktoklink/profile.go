package tiktoklink

import (
	"context"
	"errors"
	"net/url"
	"regexp"
	"strings"
)

var (
	ErrNotAProfile = errors.New("not a tiktok profile")
	ErrUnreachable = errors.New("tiktok unreachable")
)

var (
	handlePattern = regexp.MustCompile(`^[a-z0-9_.]{1,23}[a-z0-9_]$`)
	profilePath   = regexp.MustCompile(`^/@([\w.]+)(?:/|$)`)
)

// Handle reads the user name from a typed name, a profile or post link, or a short link.
// charge runs before a short link is followed.
func Handle(ctx context.Context, resolver LinkResolver, text string, charge func() error) (string, error) {
	link, ok := extract(text)
	if !ok {
		return cleanHandle(strings.TrimPrefix(strings.TrimSpace(text), "@"))
	}
	u, err := url.Parse(link)
	if err != nil {
		return "", ErrNotAProfile
	}
	if isShort(u) {
		if err := charge(); err != nil {
			return "", err
		}
		network, cancel := context.WithTimeout(ctx, Budget)
		defer cancel()
		final, err := resolver.Resolve(network, link)
		if err != nil {
			return "", ErrUnreachable
		}
		if u, err = url.Parse(final); err != nil {
			return "", ErrNotAProfile
		}
	}
	m := profilePath.FindStringSubmatch(u.Path)
	if m == nil {
		return "", ErrNotAProfile
	}
	return cleanHandle(m[1])
}

func cleanHandle(raw string) (string, error) {
	handle := strings.ToLower(raw)
	if !handlePattern.MatchString(handle) {
		return "", ErrNotAProfile
	}
	return handle, nil
}
