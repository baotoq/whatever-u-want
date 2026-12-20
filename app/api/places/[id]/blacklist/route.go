package route

import (
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

func POST(w http.ResponseWriter, r *http.Request) {
	client, partner, ok := httpx.RequirePartner(w, r)
	if !ok {
		return
	}
	var in places.BlacklistInput
	if !httpx.DecodeJSON(w, r, &in) {
		return
	}
	p, err := places.Blacklist(r.Context(), client, partner.ID, r.PathValue("id"), in, time.Now())
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, p)
}

func DELETE(w http.ResponseWriter, r *http.Request) {
	client, partner, ok := httpx.RequirePartner(w, r)
	if !ok {
		return
	}
	p, err := places.RestoreFromBlacklist(r.Context(), client, partner.ID, r.PathValue("id"), time.Now())
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, p)
}
