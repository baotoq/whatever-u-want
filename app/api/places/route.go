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
	filter, err := places.ParseFilter(r.URL.Query())
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	items, err := places.List(r.Context(), client, filter)
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]any{"items": items})
}

func POST(w http.ResponseWriter, r *http.Request) {
	client, partner, ok := httpx.RequirePartner(w, r)
	if !ok {
		return
	}
	var in places.CreateInput
	if !httpx.DecodeJSON(w, r, &in) {
		return
	}
	created, err := places.Create(r.Context(), client, partner.ID, in, time.Now())
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusCreated, created)
}
