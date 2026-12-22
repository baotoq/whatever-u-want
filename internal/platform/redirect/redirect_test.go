package redirect

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"net/url"
	"sync/atomic"
	"testing"
	"time"
)

type fakeHost struct {
	srv  *httptest.Server
	hits atomic.Int32
}

func newHost(t *testing.T, handler func(w http.ResponseWriter, r *http.Request)) *fakeHost {
	t.Helper()
	h := &fakeHost{}
	h.srv = httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h.hits.Add(1)
		handler(w, r)
	}))
	t.Cleanup(h.srv.Close)
	return h
}

func redirectTo(target func() string) func(http.ResponseWriter, *http.Request) {
	return func(w http.ResponseWriter, r *http.Request) {
		http.Redirect(w, r, target(), http.StatusFound)
	}
}

func testResolver(t *testing.T, short []*fakeHost, final string) *Resolver {
	t.Helper()
	allowed := map[string]bool{}
	hop := map[string]bool{}
	for _, h := range short {
		u, _ := url.Parse(h.srv.URL)
		allowed[u.Host] = true
		hop[u.Host] = true
	}
	allowed[final] = true
	client := short[0].srv.Client()
	client.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
	return &Resolver{
		Client:     client,
		Allowed:    func(u *url.URL) bool { return u.Scheme == "https" && allowed[u.Host] },
		NeedsHop:   func(u *url.URL) bool { return hop[u.Host] },
		MaxHops:    3,
		HopTimeout: 200 * time.Millisecond,
	}
}

func TestResolveFollowsAllowedHopsOnly(t *testing.T) {
	const finalURL = "https://maps.example/maps/place/Ph%E1%BB%9F/data=!1s0x1:0x2"

	t.Run("a 2-hop chain returns the final link without requesting it", func(t *testing.T) {
		// Arrange
		var second *fakeHost
		second = newHost(t, redirectTo(func() string { return finalURL }))
		first := newHost(t, redirectTo(func() string { return second.srv.URL + "/b" }))
		r := testResolver(t, []*fakeHost{first, second}, "maps.example")

		// Act
		got, err := r.Resolve(context.Background(), first.srv.URL+"/a")

		// Assert
		if err != nil || got != finalURL {
			t.Errorf("Resolve = %q, %v; want %q", got, err, finalURL)
		}
	})

	t.Run("a hop to a foreign host stops without requesting it", func(t *testing.T) {
		// Arrange
		foreign := newHost(t, func(w http.ResponseWriter, r *http.Request) {})
		first := newHost(t, redirectTo(func() string { return foreign.srv.URL + "/steal" }))
		r := testResolver(t, []*fakeHost{first}, "maps.example")

		// Act
		_, err := r.Resolve(context.Background(), first.srv.URL+"/a")

		// Assert
		if !errors.Is(err, ErrUnreachable) {
			t.Errorf("err = %v, want ErrUnreachable", err)
		}
		if n := foreign.hits.Load(); n != 0 {
			t.Errorf("foreign host was requested %d times", n)
		}
	})

	t.Run("a redirect loop stops after the hop limit", func(t *testing.T) {
		// Arrange
		var loop *fakeHost
		loop = newHost(t, redirectTo(func() string { return loop.srv.URL + "/again" }))
		r := testResolver(t, []*fakeHost{loop}, "maps.example")

		// Act
		_, err := r.Resolve(context.Background(), loop.srv.URL+"/a")

		// Assert
		if !errors.Is(err, ErrUnreachable) || loop.hits.Load() != 3 {
			t.Errorf("err = %v after %d requests, want ErrUnreachable after 3", err, loop.hits.Load())
		}
	})

	t.Run("a slow hop times out", func(t *testing.T) {
		// Arrange
		slow := newHost(t, func(w http.ResponseWriter, r *http.Request) {
			select {
			case <-time.After(2 * time.Second):
			case <-r.Context().Done():
			}
		})
		r := testResolver(t, []*fakeHost{slow}, "maps.example")

		// Act
		start := time.Now()
		_, err := r.Resolve(context.Background(), slow.srv.URL+"/a")

		// Assert
		if !errors.Is(err, ErrUnreachable) || time.Since(start) > time.Second {
			t.Errorf("err = %v after %v, want ErrUnreachable within the hop timeout", err, time.Since(start))
		}
	})

	t.Run("a short link that answers 200 is unreachable", func(t *testing.T) {
		// Arrange
		page := newHost(t, func(w http.ResponseWriter, r *http.Request) { _, _ = w.Write([]byte("consent")) })
		r := testResolver(t, []*fakeHost{page}, "maps.example")

		// Act
		_, err := r.Resolve(context.Background(), page.srv.URL+"/a")

		// Assert
		if !errors.Is(err, ErrUnreachable) {
			t.Errorf("err = %v, want ErrUnreachable", err)
		}
	})
}
