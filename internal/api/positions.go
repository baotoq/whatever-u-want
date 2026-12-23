package api

import (
	"log/slog"
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/mapslink"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

func setPosition(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body places.Point
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	p, err := places.SetPosition(r.Context(), client, partner.ID, r.PathValue("id"), body, time.Now())
	p, err = tidied(r.Context(), client, p, err)
	respond(w, r, http.StatusOK, p, err)
}

func dropPosition(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	p, err := places.DropPosition(r.Context(), client, r.PathValue("id"), time.Now())
	respond(w, r, http.StatusOK, p, err)
}

func findPosition(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	res, err := mapslink.FindPosition(r.Context(), client, lookupDeps().Resolver, partner.ID, r.PathValue("id"), time.Now())
	if writeQuotaExceeded(w, err) {
		return
	}
	res.Place, err = tidied(r.Context(), client, res.Place, err)
	if err == nil {
		slog.InfoContext(r.Context(), "position lookup", "place", res.Place.ID, "found", res.Found)
	}
	respond(w, r, http.StatusOK, res, err)
}
