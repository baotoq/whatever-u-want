package route

import (
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

func GET(w http.ResponseWriter, r *http.Request) {
	client, _, ok := httpx.RequirePartner(w, r)
	if !ok {
		return
	}
	p, err := places.Get(r.Context(), client, r.PathValue("id"), time.Now())
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, p)
}

func PATCH(w http.ResponseWriter, r *http.Request) {
	client, partner, ok := httpx.RequirePartner(w, r)
	if !ok {
		return
	}
	var in places.UpdateInput
	if !httpx.DecodeJSON(w, r, &in) {
		return
	}
	p, err := places.Update(r.Context(), client, partner.ID, r.PathValue("id"), in, time.Now())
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
	if err := places.Remove(r.Context(), client, partner.ID, r.PathValue("id"), time.Now()); err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusNoContent, nil)
}
