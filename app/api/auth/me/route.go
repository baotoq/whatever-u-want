package route

import (
	"net/http"

	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

func GET(w http.ResponseWriter, r *http.Request) {
	_, partner, ok := httpx.RequirePartner(w, r)
	if !ok {
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]any{"partner": partner})
}
