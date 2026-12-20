package route

import (
	"net/http"

	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

func POST(w http.ResponseWriter, r *http.Request) {
	client, _, ok := httpx.RequirePartner(w, r)
	if !ok {
		return
	}
	if err := auth.SignOut(r.Context(), client, httpx.SessionToken(r)); err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	httpx.ClearSessionCookie(w, r)
	w.WriteHeader(http.StatusNoContent)
}
