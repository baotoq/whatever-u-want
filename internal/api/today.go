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

type lockBody struct {
	PlaceID string `json:"placeId"`
	today.When
}

func lockToday(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body lockBody
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	state, err := today.Lock(r.Context(), client, partner, body.PlaceID, body.When, time.Now())
	respond(w, r, http.StatusOK, state, err)
}

func reopenToday(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	state, err := today.Reopen(r.Context(), client, time.Now())
	respond(w, r, http.StatusOK, state, err)
}

func moveToday(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	var body today.When
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	state, err := today.Move(r.Context(), client, body, time.Now())
	respond(w, r, http.StatusOK, state, err)
}

func chooseToday(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	body, passed, ok := decodePick(w, r)
	if !ok {
		return
	}
	state, err := today.Choose(r.Context(), client, partner, body.PlaceID, passed, time.Now())
	respond(w, r, http.StatusOK, state, err)
}

type changeBody struct {
	PlaceID string `json:"placeId"`
}

func changeToday(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body changeBody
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

type switchBody struct {
	PickID  string `json:"pickId"`
	PlaceID string `json:"placeId"`
}

func switchToday(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body switchBody
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	state, err := today.Switch(r.Context(), client, partner, body.PickID, body.PlaceID, time.Now())
	respond(w, r, http.StatusOK, state, err)
}

func notGone(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	undo, err := today.NotGone(r.Context(), client, r.PathValue("id"), time.Now())
	purgePhotos(r.Context(), client)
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
