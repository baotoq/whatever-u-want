package api

import (
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/history"
)

func listPicks(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	page, err := history.Timeline(r.Context(), client, r.URL.Query().Get("before"), time.Now())
	respond(w, r, http.StatusOK, page, err)
}

func pickSummary(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	s, err := history.MonthSummary(r.Context(), client, r.URL.Query().Get("month"), time.Now())
	respond(w, r, http.StatusOK, s, err)
}

func deletePick(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	err := history.Delete(r.Context(), client, r.PathValue("id"))
	purgePhotos(r.Context(), client)
	respond(w, r, http.StatusNoContent, nil, err)
}
