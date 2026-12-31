package api

import (
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/cinemas"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

func listCinemas(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	items, err := cinemas.List(r.Context(), client)
	respond(w, r, http.StatusOK, map[string]any{"items": items}, err)
}

func getCinema(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	c, err := cinemas.Get(r.Context(), client, r.PathValue("id"))
	respond(w, r, http.StatusOK, c, err)
}

func createCinema(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body cinemas.Input
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	c, err := cinemas.Create(r.Context(), client, partner.ID, body, time.Now())
	respond(w, r, http.StatusCreated, c, err)
}

func updateCinema(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body cinemas.Input
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	c, err := cinemas.Update(r.Context(), client, partner.ID, r.PathValue("id"), body, time.Now())
	respond(w, r, http.StatusOK, c, err)
}

func removeCinema(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	err := cinemas.Remove(r.Context(), client, r.PathValue("id"), time.Now())
	respond(w, r, http.StatusNoContent, nil, err)
}

func restoreCinema(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	c, err := cinemas.Restore(r.Context(), client, r.PathValue("id"))
	respond(w, r, http.StatusOK, c, err)
}

func addSeat(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body cinemas.SeatInput
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	c, err := cinemas.AddSeat(r.Context(), client, partner.ID, r.PathValue("id"), body, time.Now())
	respond(w, r, http.StatusCreated, c, err)
}

func removeSeat(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	c, err := cinemas.RemoveSeat(r.Context(), client, r.PathValue("id"), r.PathValue("seat"), time.Now())
	respond(w, r, http.StatusOK, c, err)
}

func restoreSeat(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	c, err := cinemas.RestoreSeat(r.Context(), client, r.PathValue("id"), r.PathValue("seat"))
	respond(w, r, http.StatusOK, c, err)
}
