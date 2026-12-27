package api

import (
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/reviewers"
)

type reviewerBody struct {
	Text string `json:"text"`
}

func listReviewers(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	list, err := reviewers.Read(r.Context(), client, time.Now())
	respond(w, r, http.StatusOK, list, err)
}

func addReviewer(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body reviewerBody
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	text := []rune(body.Text)
	now := time.Now()
	err := reviewers.Add(r.Context(), client, tiktokDeps().Resolver, partner.ID, string(text[:min(len(text), maxLookupText)]), now)
	if writeQuotaExceeded(w, err) {
		return
	}
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	list, err := reviewers.Read(r.Context(), client, now)
	respond(w, r, http.StatusCreated, list, err)
}

func removeReviewer(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	err := reviewers.Remove(r.Context(), client, r.PathValue("id"))
	respond(w, r, http.StatusNoContent, nil, err)
}
