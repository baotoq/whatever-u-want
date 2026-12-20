package mapslink

import (
	"context"
	"encoding/json"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/baotoq/whatever-u-want/internal/textkey"
)

const userAgent = "whatever-u-want/1.0 (+https://github.com/baotoq/whatever-u-want)"

const minQuerySegments = 2

type Geocoder struct {
	Client      *http.Client
	BaseURL     string
	CallTimeout time.Duration
	Spacing     time.Duration

	mu   sync.Mutex
	last time.Time
}

func NewGeocoder() *Geocoder {
	return &Geocoder{
		Client:      &http.Client{},
		BaseURL:     "https://nominatim.openstreetmap.org/search",
		CallTimeout: 2 * time.Second,
		Spacing:     time.Second,
	}
}

func (g *Geocoder) Search(ctx context.Context, address []string) (lat, lng float64, ok bool, err error) {
	segments := withoutCountry(address)
	for _, query := range geocodeQueries(segments) {
		lat, lng, ok, err = g.search(ctx, query)
		if err != nil || ok {
			return lat, lng, ok, err
		}
	}
	return 0, 0, false, nil
}

func geocodeQueries(segments []string) []string {
	var queries []string
	if len(segments) >= minQuerySegments {
		queries = append(queries, strings.Join(segments, ", "))
	}
	if len(segments) > minQuerySegments+1 {
		queries = append(queries, strings.Join(segments[1:], ", "))
	}
	return queries
}

func withoutCountry(segments []string) []string {
	out := segments
	for len(out) > 0 {
		last := textkey.Fold(out[len(out)-1])
		if last != "vietnam" && last != "viet nam" && strings.ContainsFunc(last, isLatinLetter) {
			break
		}
		out = out[:len(out)-1]
	}
	return out
}

func isLatinLetter(r rune) bool {
	return r >= 'a' && r <= 'z'
}

func (g *Geocoder) search(ctx context.Context, query string) (float64, float64, bool, error) {
	if err := g.wait(ctx); err != nil {
		return 0, 0, false, err
	}
	ctx, cancel := context.WithTimeout(ctx, g.CallTimeout)
	defer cancel()

	params := url.Values{"q": {query}, "format": {"jsonv2"}, "countrycodes": {"vn"}, "limit": {"1"}}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, g.BaseURL+"?"+params.Encode(), nil)
	if err != nil {
		return 0, 0, false, err
	}
	req.Header.Set("User-Agent", userAgent)
	resp, err := g.Client.Do(req)
	if err != nil {
		return 0, 0, false, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return 0, 0, false, nil
	}
	var hits []struct {
		Lat string `json:"lat"`
		Lon string `json:"lon"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(nil, resp.Body, 64<<10)).Decode(&hits); err != nil || len(hits) == 0 {
		return 0, 0, false, nil
	}
	lat, err1 := strconv.ParseFloat(hits[0].Lat, 64)
	lng, err2 := strconv.ParseFloat(hits[0].Lon, 64)
	if err1 != nil || err2 != nil {
		return 0, 0, false, nil
	}
	return lat, lng, true, nil
}

func (g *Geocoder) wait(ctx context.Context) error {
	g.mu.Lock()
	defer g.mu.Unlock()
	delay := time.Until(g.last.Add(g.Spacing))
	if delay > 0 {
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-time.After(delay):
		}
	}
	g.last = time.Now()
	return nil
}
