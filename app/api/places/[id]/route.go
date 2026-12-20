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
