package api

import (
	"errors"
	"log/slog"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/mapslink"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/quota"
	"github.com/google/uuid"
)

const maxLookupText = 4000

var lookupDeps = sync.OnceValue(func() mapslink.Deps {
	return mapslink.Deps{Resolver: mapslink.NewResolver(), Geocoder: mapslink.NewGeocoder()}
})

type lookupBody struct {
	Text    string  `json:"text"`
	PlaceID *string `json:"placeId"`
}

func decodeLookup(w http.ResponseWriter, r *http.Request) (text string, editing *uuid.UUID, ok bool) {
	var body lookupBody
	if !httpx.DecodeJSON(w, r, &body) {
		return "", nil, false
	}
	errs := httpx.FieldErrors{}
	if strings.TrimSpace(body.Text) == "" {
		errs["text"] = "required"
	} else if utf8.RuneCountInString(body.Text) > maxLookupText {
		errs["text"] = "too_long"
	}
	if body.PlaceID != nil {
		id, err := uuid.Parse(*body.PlaceID)
		if err != nil {
			errs["placeId"] = "invalid"
		}
		editing = &id
	}
	if len(errs) > 0 {
		httpx.WriteError(w, r, errs)
		return "", nil, false
	}
	return body.Text, editing, true
}

func writeQuotaExceeded(w http.ResponseWriter, err error) bool {
	var exceeded quota.ExceededError
	if !errors.As(err, &exceeded) {
		return false
	}
	httpx.WriteJSON(w, http.StatusTooManyRequests, map[string]any{
		"error":   "too_many_lookups",
		"retryAt": exceeded.RetryAt.Format(time.RFC3339),
	})
	return true
}

func lookupMapsLink(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	text, editing, ok := decodeLookup(w, r)
	if !ok {
		return
	}
	res, err := mapslink.Lookup(r.Context(), client, lookupDeps(), partner.ID, text, editing, time.Now())
	if writeQuotaExceeded(w, err) {
		return
	}
	if err == nil {
		slog.InfoContext(r.Context(), "maps lookup", "host", linkHost(res.Link), "reason", deref(res.Reason), "area", res.Area != nil)
	}
	respond(w, r, http.StatusOK, res, err)
}

func linkHost(link *string) string {
	if link == nil {
		return ""
	}
	u, err := url.Parse(*link)
	if err != nil {
		return ""
	}
	return u.Hostname()
}

func deref(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}
