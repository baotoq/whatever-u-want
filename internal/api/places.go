package api

import (
	"context"
	"log/slog"
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/autofill"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

func respond(w http.ResponseWriter, r *http.Request, status int, body any, err error) {
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	httpx.WriteJSON(w, status, body)
}

func tidied(ctx context.Context, client *ent.Client, p *places.Place, err error) (*places.Place, error) {
	if err != nil || p == nil || tidyUp(ctx, client) == 0 {
		return p, err
	}
	return places.Get(ctx, client, p.ID.String(), time.Now())
}

func tidyUp(ctx context.Context, client *ent.Client) int {
	n, err := autofill.Run(ctx, client)
	if err != nil && ctx.Err() == nil {
		slog.WarnContext(ctx, "filling in tags and areas failed", "error", err)
	}
	return n
}

func forgetTurnDowns(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	p, err := places.ForgetTurnDowns(r.Context(), client, r.PathValue("id"), time.Now())
	respond(w, r, http.StatusOK, p, err)
}

func listPlaces(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	filter, err := places.ParseFilter(r.URL.Query())
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	items, err := places.List(r.Context(), client, filter)
	respond(w, r, http.StatusOK, map[string]any{"items": items}, err)
}

func createPlace(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var in places.CreateInput
	if !httpx.DecodeJSON(w, r, &in) {
		return
	}
	p, err := places.Create(r.Context(), client, partner.ID, in, time.Now())
	p, err = tidied(r.Context(), client, p, err)
	respond(w, r, http.StatusCreated, p, err)
}

func checkName(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	kind, err := places.ParseKind(r.URL.Query().Get("kind"))
	if err != nil {
		httpx.WriteError(w, r, httpx.FieldErrors{"kind": "invalid"})
		return
	}
	duplicates, err := places.CheckName(r.Context(), client, kind, r.URL.Query().Get("name"), time.Now())
	respond(w, r, http.StatusOK, map[string]any{"duplicates": duplicates}, err)
}

func listMissed(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	items, err := places.Missed(r.Context(), client, time.Now())
	respond(w, r, http.StatusOK, map[string]any{"items": items}, err)
}

func listRemoved(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	items, err := places.ListRemoved(r.Context(), client, time.Now())
	respond(w, r, http.StatusOK, map[string]any{"items": items}, err)
}

func getPlace(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	p, err := places.Get(r.Context(), client, r.PathValue("id"), time.Now())
	respond(w, r, http.StatusOK, p, err)
}

func updatePlace(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var in places.UpdateInput
	if !httpx.DecodeJSON(w, r, &in) {
		return
	}
	p, err := places.Update(r.Context(), client, partner.ID, r.PathValue("id"), in, time.Now())
	p, err = tidied(r.Context(), client, p, err)
	respond(w, r, http.StatusOK, p, err)
}

func removePlace(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	err := places.Remove(r.Context(), client, partner.ID, r.PathValue("id"), time.Now())
	respond(w, r, http.StatusNoContent, nil, err)
}

func restoreRemoved(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	p, err := places.RestoreRemoved(r.Context(), client, partner.ID, r.PathValue("id"), time.Now())
	respond(w, r, http.StatusOK, p, err)
}

func setStatus(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var in places.StatusInput
	if !httpx.DecodeJSON(w, r, &in) {
		return
	}
	p, err := places.SetStatus(r.Context(), client, partner.ID, r.PathValue("id"), in, time.Now())
	respond(w, r, http.StatusOK, p, err)
}

func markRegular(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	p, err := places.SetRegular(r.Context(), client, partner.ID, r.PathValue("id"), true, time.Now())
	respond(w, r, http.StatusOK, p, err)
}

func unmarkRegular(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	p, err := places.SetRegular(r.Context(), client, partner.ID, r.PathValue("id"), false, time.Now())
	respond(w, r, http.StatusOK, p, err)
}

func blacklist(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var in places.BlacklistInput
	if !httpx.DecodeJSON(w, r, &in) {
		return
	}
	p, err := places.Blacklist(r.Context(), client, partner.ID, r.PathValue("id"), in, time.Now())
	respond(w, r, http.StatusOK, p, err)
}

func restoreFromBlacklist(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	p, err := places.RestoreFromBlacklist(r.Context(), client, partner.ID, r.PathValue("id"), time.Now())
	respond(w, r, http.StatusOK, p, err)
}

func areas(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	items, err := places.Areas(r.Context(), client, r.URL.Query().Get("q"))
	respond(w, r, http.StatusOK, map[string]any{"items": items}, err)
}
