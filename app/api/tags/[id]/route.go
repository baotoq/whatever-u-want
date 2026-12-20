package route

import (
	"net/http"

	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/tags"
)

func PATCH(w http.ResponseWriter, r *http.Request) {
	client, _, ok := httpx.RequirePartner(w, r)
	if !ok {
		return
	}
	var in tags.RenameInput
	if !httpx.DecodeJSON(w, r, &in) {
		return
	}
	t, err := tags.Rename(r.Context(), client, r.PathValue("id"), in)
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, t)
}

func DELETE(w http.ResponseWriter, r *http.Request) {
	client, _, ok := httpx.RequirePartner(w, r)
	if !ok {
		return
	}
	if err := tags.Delete(r.Context(), client, r.PathValue("id")); err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	httpx.WriteJSON(w, http.StatusNoContent, nil)
}
