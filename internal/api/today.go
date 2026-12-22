package api

import (
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/today"
)

func readToday(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	state, err := today.Read(r.Context(), client, time.Now())
	respond(w, r, http.StatusOK, state, err)
}

func lockToday(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body lockBody
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	state, err := today.Lock(r.Context(), client, partner, body.PlaceID, time.Now())
	respond(w, r, http.StatusOK, state, err)
}

func changeToday(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body lockBody
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	state, err := today.Change(r.Context(), client, partner, body.PlaceID, time.Now())
	respond(w, r, http.StatusOK, state, err)
}

func restartToday(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	state, err := today.Restart(r.Context(), client, time.Now())
	respond(w, r, http.StatusOK, state, err)
}

func notGone(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	undo, err := today.NotGone(r.Context(), client, r.PathValue("id"), time.Now())
	respond(w, r, http.StatusOK, undo, err)
}

func undoNotGone(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	var body today.Undo
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	err := today.UndoNotGone(r.Context(), client, body, time.Now())
	respond(w, r, http.StatusNoContent, nil, err)
}
