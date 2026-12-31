package api

import (
	"log/slog"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/quickadd"
)

type readLinkBody struct {
	Text string `json:"text"`
}

type saveDraftBody struct {
	Place    places.CreateInput `json:"place"`
	Cover    string             `json:"cover"`
	KeepTags bool               `json:"keepTags"`
}

func readLink(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body readLinkBody
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	if strings.TrimSpace(body.Text) == "" {
		httpx.WriteError(w, r, httpx.FieldErrors{"text": "required"})
		return
	}
	if utf8.RuneCountInString(body.Text) > maxLookupText {
		httpx.WriteError(w, r, httpx.FieldErrors{"text": "too_long"})
		return
	}
	draft, err := quickadd.Read(r.Context(), client, quickAddDeps(client, partner, time.Now()), body.Text)
	if writeQuotaExceeded(w, err) {
		return
	}
	respond(w, r, http.StatusOK, draft, err)
}

func saveDraft(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body saveDraftBody
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	body.Place.KeepTags = body.KeepTags
	now := time.Now()
	p, err := quickadd.Save(r.Context(), client, quickAddDeps(client, partner, now), partner.ID, body.Place, body.Cover, now)
	p, err = tidied(r.Context(), client, p, err)
	respond(w, r, http.StatusCreated, p, err)
}

func quickAddDeps(client *ent.Client, partner auth.Partner, now time.Time) quickadd.Deps {
	return quickadd.NewDeps(client, lookupDeps(), tiktokDeps(), partner.ID, now)
}

func saveLink(r *http.Request, client *ent.Client, partner auth.Partner, text string, now time.Time) (quickadd.Result, error) {
	res, err := quickadd.Add(r.Context(), client, quickAddDeps(client, partner, now), partner.ID, text, now)
	res.Place, err = tidied(r.Context(), client, res.Place, err)
	if err == nil {
		slog.InfoContext(r.Context(), "quick add", "saved", res.Place != nil, "reason", deref(res.Reason),
			"matches", len(res.Matches), "picture", res.Place != nil && res.Place.Picture != nil)
	}
	return res, err
}
