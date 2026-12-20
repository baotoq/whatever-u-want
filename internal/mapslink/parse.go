package mapslink

import (
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/baotoq/whatever-u-want/internal/places"
)

const maxNameLen = 120

var (
	placePoint  = regexp.MustCompile(`!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)`)
	searchPoint = regexp.MustCompile(`^/maps/search/(-?\d+(?:\.\d+)?),\s*\+?(-?\d+(?:\.\d+)?)`)
	bareLatLng  = regexp.MustCompile(`^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$`)
	degrees     = regexp.MustCompile(`^\s*\d+°\d+'[\d.]+"[NS]\s+\d+°\d+'[\d.]+"[EW]\s*$`)
)

type Target struct {
	Name     string
	Address  []string
	HasPoint bool
	Lat, Lng float64
	PlaceID  string
}

func (t Target) IsPlace() bool {
	return t.Name != "" || t.HasPoint
}

func Parse(raw string) Target {
	var t Target
	u, err := url.Parse(raw)
	if err != nil {
		return t
	}
	t.PlaceID = places.MapsPlaceIDFromURL(raw)

	if m := placePoint.FindStringSubmatch(raw); m != nil {
		t.setPoint(m[1], m[2])
	}
	path, _ := url.PathUnescape(u.EscapedPath())
	if m := searchPoint.FindStringSubmatch(path); m != nil {
		t.setPoint(m[1], m[2])
		return t
	}

	var text string
	if q := u.Query().Get("q"); q != "" {
		text = q
	}
	if rest, ok := strings.CutPrefix(u.EscapedPath(), "/maps/place/"); ok {
		segment, _, _ := strings.Cut(rest, "/")
		if unescaped, err := url.PathUnescape(strings.ReplaceAll(segment, "+", "%20")); err == nil {
			text = unescaped
		}
	}
	if text == "" {
		return t
	}
	if m := bareLatLng.FindStringSubmatch(text); m != nil {
		t.setPoint(m[1], m[2])
		return t
	}
	if degrees.MatchString(text) {
		return t
	}

	parts := strings.Split(text, ",")
	t.Name = cleanName(parts[0])
	for _, p := range parts[1:] {
		if p = strings.Join(strings.Fields(p), " "); p != "" {
			t.Address = append(t.Address, p)
		}
	}
	return t
}

func (t *Target) setPoint(lat, lng string) {
	la, err1 := strconv.ParseFloat(lat, 64)
	ln, err2 := strconv.ParseFloat(lng, 64)
	if err1 != nil || err2 != nil || la < -90 || la > 90 || ln < -180 || ln > 180 {
		return
	}
	t.HasPoint, t.Lat, t.Lng = true, la, ln
}

func cleanName(s string) string {
	s = strings.Join(strings.Fields(s), " ")
	if utf8.RuneCountInString(s) <= maxNameLen {
		return s
	}
	return strings.TrimSpace(string([]rune(s)[:maxNameLen]))
}
