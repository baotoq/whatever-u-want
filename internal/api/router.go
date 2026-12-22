package api

import (
	"net/http"
	"sync"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

var (
	handlerOnce sync.Once
	handler     http.Handler
)

func Handler() http.Handler {
	handlerOnce.Do(func() {
		mux := http.NewServeMux()

		mux.HandleFunc("GET /api/health", health)

		mux.HandleFunc("POST /api/auth/signin", signIn)
		mux.HandleFunc("POST /api/auth/signout", authed(signOut))
		mux.HandleFunc("GET /api/auth/me", me)

		mux.HandleFunc("GET /api/places", authed(listPlaces))
		mux.HandleFunc("POST /api/places", authed(createPlace))
		mux.HandleFunc("GET /api/places/check-name", authed(checkName))
		mux.HandleFunc("GET /api/places/removed", authed(listRemoved))
		mux.HandleFunc("GET /api/places/missed", authed(listMissed))
		mux.HandleFunc("GET /api/places/{id}", authed(getPlace))
		mux.HandleFunc("GET /api/places/{id}/photos", authed(placePhotos))
		mux.HandleFunc("PATCH /api/places/{id}", authed(updatePlace))
		mux.HandleFunc("DELETE /api/places/{id}", authed(removePlace))
		mux.HandleFunc("POST /api/places/{id}/restore", authed(restoreRemoved))
		mux.HandleFunc("PUT /api/places/{id}/status", authed(setStatus))
		mux.HandleFunc("POST /api/places/{id}/blacklist", authed(blacklist))
		mux.HandleFunc("DELETE /api/places/{id}/blacklist", authed(restoreFromBlacklist))

		mux.HandleFunc("PUT /api/places/{id}/position", authed(setPosition))
		mux.HandleFunc("DELETE /api/places/{id}/position", authed(dropPosition))
		mux.HandleFunc("POST /api/places/{id}/position/find", authed(findPosition))

		mux.HandleFunc("GET /api/areas", authed(areas))
		mux.HandleFunc("POST /api/maps/lookup", authed(lookupMapsLink))
		mux.HandleFunc("POST /api/tiktok/lookup", authed(lookupTikTokLink))

		mux.HandleFunc("POST /api/picker/suggest", authed(suggest))
		mux.HandleFunc("POST /api/picks", authed(lockPick))
		mux.HandleFunc("GET /api/picks", authed(listPicks))
		mux.HandleFunc("GET /api/picks/today", authed(todayPick))
		mux.HandleFunc("GET /api/picks/summary", authed(pickSummary))
		mux.HandleFunc("DELETE /api/picks/{id}", authed(deletePick))
		mux.HandleFunc("PUT /api/picks/{id}/photo", authed(savePhoto))
		mux.HandleFunc("DELETE /api/picks/{id}/photo", authed(removePhoto))
		mux.HandleFunc("GET /api/photos/{id}", authed(readPhoto))

		mux.HandleFunc("GET /api/offline/snapshot", offlineSnapshot)

		mux.HandleFunc("GET /api/tags", authed(listTags))
		mux.HandleFunc("POST /api/tags", authed(createTag))
		mux.HandleFunc("PATCH /api/tags/{id}", authed(renameTag))
		mux.HandleFunc("DELETE /api/tags/{id}", authed(deleteTag))

		mux.HandleFunc("/api/", func(w http.ResponseWriter, r *http.Request) {
			httpx.WriteJSON(w, http.StatusNotFound, httpx.ErrorBody{Error: "not_found"})
		})
		handler = mux
	})
	return handler
}

type authedFunc func(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner)

func authed(fn authedFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		client, partner, ok := httpx.RequirePartner(w, r)
		if !ok {
			return
		}
		fn(w, r, client, partner)
	}
}
