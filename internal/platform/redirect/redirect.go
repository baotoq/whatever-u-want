package redirect

import (
	"context"
	"errors"
	"net/http"
	"net/url"
	"time"
)

var ErrUnreachable = errors.New("link unreachable")

const UserAgent = "whatever-u-want/1.0 (+https://github.com/baotoq/whatever-u-want)"

type Resolver struct {
	Client     *http.Client
	Allowed    func(*url.URL) bool
	NeedsHop   func(*url.URL) bool
	MaxHops    int
	HopTimeout time.Duration
}

func New(allowed, needsHop func(*url.URL) bool) *Resolver {
	return &Resolver{
		Client: &http.Client{
			CheckRedirect: Never,
		},
		Allowed:    allowed,
		NeedsHop:   needsHop,
		MaxHops:    3,
		HopTimeout: 2 * time.Second,
	}
}

func Never(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }

func (r *Resolver) Resolve(ctx context.Context, link string) (string, error) {
	current, err := url.Parse(link)
	if err != nil {
		return "", ErrUnreachable
	}
	for hop := 0; ; hop++ {
		if !r.Allowed(current) {
			return "", ErrUnreachable
		}
		if !r.NeedsHop(current) {
			return current.String(), nil
		}
		if hop == r.MaxHops {
			return "", ErrUnreachable
		}
		next, err := r.hop(ctx, current)
		if err != nil {
			return "", err
		}
		current = next
	}
}

func (r *Resolver) hop(ctx context.Context, u *url.URL) (*url.URL, error) {
	ctx, cancel := context.WithTimeout(ctx, r.HopTimeout)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, u.String(), nil)
	if err != nil {
		return nil, ErrUnreachable
	}
	req.Header.Set("User-Agent", UserAgent)
	resp, err := r.Client.Do(req)
	if err != nil {
		return nil, ErrUnreachable
	}
	_ = resp.Body.Close()
	if resp.StatusCode < 300 || resp.StatusCode > 399 {
		return nil, ErrUnreachable
	}
	loc, err := resp.Location()
	if err != nil {
		return nil, ErrUnreachable
	}
	return loc, nil
}
