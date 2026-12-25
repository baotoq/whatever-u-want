package api

import (
	"log/slog"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/quickadd"
)

type quickAddBody struct {
	Text  string `json:"text"`
	Force bool   `json:"force"`
}

func quickAdd(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body quickAddBody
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
	res, err := saveLink(r, client, partner, body.Text, body.Force, time.Now())
	if writeQuotaExceeded(w, err) {
		return
	}
	respond(w, r, http.StatusOK, res, err)
}

func saveLink(r *http.Request, client *ent.Client, partner auth.Partner, text string, force bool, now time.Time) (quickadd.Result, error) {
	deps := quickadd.NewDeps(client, lookupDeps(), tiktokDeps(), partner.ID, now)
	res, err := quickadd.Add(r.Context(), client, deps, partner.ID, text, force, now)
	res.Place, err = tidied(r.Context(), client, res.Place, err)
	if err == nil {
		slog.InfoContext(r.Context(), "quick add", "saved", res.Place != nil, "reason", deref(res.Reason),
			"matches", len(res.Matches), "picture", res.Place != nil && res.Place.Picture != nil)
	}
	return res, err
}
