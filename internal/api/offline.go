package api

import (
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/internal/picker"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

func offlineSnapshot(w http.ResponseWriter, r *http.Request) {
	client, session, ok := httpx.RequireSession(w, r)
	if !ok {
		return
	}
	now := time.Now()
	today, err := picker.Today(r.Context(), client, now)
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	snap, err := places.TakeSnapshot(r.Context(), client, session, today, now)
	respond(w, r, http.StatusOK, snap, err)
}
