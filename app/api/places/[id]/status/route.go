package route

import (
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

func PUT(w http.ResponseWriter, r *http.Request) {
	client, partner, ok := httpx.RequirePartner(w, r)
	if !ok {
		return
	}
	var in places.StatusInput
	if !httpx.DecodeJSON(w, r, &in) {
		return
	}
	p, err := places.SetStatus(r.Context(), client, partner.ID, r.PathValue("id"), in, time.Now())
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, p)
}
