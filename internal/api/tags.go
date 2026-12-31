package api

import (
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/tags"
	"github.com/baotoq/whatever-u-want/internal/taste"
)

func listTags(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	kind, err := tags.ParseKind(r.URL.Query().Get("kind"))
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	items, err := tags.List(r.Context(), client, kind)
	respond(w, r, http.StatusOK, map[string]any{"items": items}, err)
}

func createTag(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	var in tags.CreateInput
	if !httpx.DecodeJSON(w, r, &in) {
		return
	}
	t, created, err := tags.Create(r.Context(), client, in)
	status := http.StatusOK
	if created {
		status = http.StatusCreated
	}
	respond(w, r, status, t, err)
}

func renameTag(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	var in tags.RenameInput
	if !httpx.DecodeJSON(w, r, &in) {
		return
	}
	t, err := tags.Rename(r.Context(), client, r.PathValue("id"), in)
	respond(w, r, http.StatusOK, t, err)
}

func deleteTag(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	err := tags.Delete(r.Context(), client, r.PathValue("id"))
	respond(w, r, http.StatusNoContent, nil, err)
}

func listTaste(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	items, err := taste.Learn(r.Context(), client, time.Now())
	respond(w, r, http.StatusOK, map[string]any{"items": items}, err)
}

type tasteBody struct {
	Ignored bool `json:"ignored"`
}

func setTaste(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	var body tasteBody
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	err := taste.Ignore(r.Context(), client, r.PathValue("id"), body.Ignored)
	respond(w, r, http.StatusNoContent, nil, err)
}
