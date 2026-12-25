package api

import (
	"errors"
	"log/slog"
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/db"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/quickadd"
	"github.com/baotoq/whatever-u-want/internal/quota"
)

const unknownShareKey = "Phím tắt này hết dùng được rồi, mở app cài lại nha."

type shareBody struct {
	Key  string `json:"key"`
	Text string `json:"text"`
}

func share(w http.ResponseWriter, r *http.Request) {
	var body shareBody
	if err := httpx.ReadJSON(w, r, &body); err != nil {
		httpx.WriteText(w, http.StatusBadRequest, quickadd.Failed)
		return
	}
	res, err := saveShared(r, body, time.Now())
	switch {
	case errors.Is(err, auth.ErrUnauthenticated):
		httpx.WriteText(w, http.StatusUnauthorized, unknownShareKey)
	case errors.As(err, new(quota.ExceededError)):
		httpx.WriteText(w, http.StatusTooManyRequests, quickadd.Answer(res, err))
	case err != nil:
		slog.ErrorContext(r.Context(), "share failed", "error", err)
		httpx.WriteText(w, http.StatusInternalServerError, quickadd.Answer(res, err))
	default:
		httpx.WriteText(w, http.StatusOK, quickadd.Answer(res, nil))
	}
}

func saveShared(r *http.Request, body shareBody, now time.Time) (quickadd.Result, error) {
	client, err := db.Client()
	if err != nil {
		return quickadd.Result{}, err
	}
	partner, err := auth.PartnerOfShareKey(r.Context(), client, body.Key, now)
	if err != nil {
		return quickadd.Result{}, err
	}
	text := []rune(body.Text)
	return saveLink(r, client, partner, string(text[:min(len(text), maxLookupText)]), false, now)
}

func readShareKey(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	key, err := auth.ReadShareKey(r.Context(), client, partner.ID)
	respond(w, r, http.StatusOK, map[string]any{"key": key}, err)
}

func newShareKey(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	secret, err := auth.NewShareKey(r.Context(), client, partner.ID, time.Now())
	respond(w, r, http.StatusCreated, map[string]string{"secret": secret}, err)
}

func dropShareKey(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	respond(w, r, http.StatusNoContent, nil, auth.DropShareKey(r.Context(), client, partner.ID))
}
