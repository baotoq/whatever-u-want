package api

import (
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

func ratePlace(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body places.RateInput
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	p, err := places.Rate(r.Context(), client, partner.ID, r.PathValue("id"), body, time.Now())
	respond(w, r, http.StatusOK, p, err)
}

func unratePlace(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	p, err := places.Unrate(r.Context(), client, partner.ID, r.PathValue("id"), time.Now())
	respond(w, r, http.StatusOK, p, err)
}
