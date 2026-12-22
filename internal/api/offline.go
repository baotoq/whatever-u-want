package api

import (
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/today"
)

func offlineSnapshot(w http.ResponseWriter, r *http.Request) {
	client, session, ok := httpx.RequireSession(w, r)
	if !ok {
		return
	}
	now := time.Now()
	if err := today.Settle(r.Context(), client, now); err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	state, err := today.Read(r.Context(), client, now)
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	snap, err := places.TakeSnapshot(r.Context(), client, session, state.Pick, state, now)
	respond(w, r, http.StatusOK, snap, err)
}
