package api

import (
	"net/http"
	"sync"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/today"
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
		mux.HandleFunc("POST /api/places/{id}/pictures", authed(addPlacePicture))
		mux.HandleFunc("DELETE /api/places/{id}/pictures/{picture}", authed(removePlacePicture))
		mux.HandleFunc("PUT /api/places/{id}/pictures/{picture}/cover", authed(setPlaceCover))
		mux.HandleFunc("PATCH /api/places/{id}", authed(updatePlace))
		mux.HandleFunc("DELETE /api/places/{id}", authed(removePlace))
		mux.HandleFunc("POST /api/places/{id}/restore", authed(restoreRemoved))
		mux.HandleFunc("PUT /api/places/{id}/status", authed(setStatus))
		mux.HandleFunc("PUT /api/places/{id}/regular", authed(markRegular))
		mux.HandleFunc("DELETE /api/places/{id}/regular", authed(unmarkRegular))
		mux.HandleFunc("POST /api/places/{id}/blacklist", authed(blacklist))
		mux.HandleFunc("DELETE /api/places/{id}/blacklist", authed(restoreFromBlacklist))

		mux.HandleFunc("PUT /api/places/{id}/rating", authed(ratePlace))
		mux.HandleFunc("DELETE /api/places/{id}/rating", authed(unratePlace))

		mux.HandleFunc("DELETE /api/places/{id}/turn-downs", authed(forgetTurnDowns))

		mux.HandleFunc("PUT /api/places/{id}/position", authed(setPosition))
		mux.HandleFunc("DELETE /api/places/{id}/position", authed(dropPosition))
		mux.HandleFunc("POST /api/places/{id}/position/find", authed(findPosition))

		mux.HandleFunc("GET /api/areas", authed(areas))
		mux.HandleFunc("POST /api/quick-add/read", authed(readLink))
		mux.HandleFunc("POST /api/quick-add/save", authed(saveDraft))
		mux.HandleFunc("POST /api/share", share)
		mux.HandleFunc("GET /api/share-key", authed(readShareKey))
		mux.HandleFunc("POST /api/share-key", authed(newShareKey))
		mux.HandleFunc("DELETE /api/share-key", authed(dropShareKey))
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
		mux.HandleFunc("GET /api/pictures/{id}", authed(readPicture))

		mux.HandleFunc("POST /api/picks/{id}/not-gone", authed(notGone))
		mux.HandleFunc("POST /api/picks/undo-not-gone", authed(undoNotGone))

		mux.HandleFunc("GET /api/today", authed(readToday))
		mux.HandleFunc("POST /api/today/lock", authed(lockToday))
		mux.HandleFunc("DELETE /api/today/lock", authed(reopenToday))
		mux.HandleFunc("PUT /api/today/day", authed(moveToday))
		mux.HandleFunc("PUT /api/today/place", authed(chooseToday))
		mux.HandleFunc("POST /api/today/change", authed(changeToday))
		mux.HandleFunc("POST /api/today/restart", authed(restartToday))
		mux.HandleFunc("POST /api/today/switch", authed(switchToday))

		mux.HandleFunc("GET /api/offline/snapshot", offlineSnapshot)

		mux.HandleFunc("GET /api/reviewers", authed(listReviewers))
		mux.HandleFunc("POST /api/reviewers", authed(addReviewer))
		mux.HandleFunc("DELETE /api/reviewers/{id}", authed(removeReviewer))

		mux.HandleFunc("GET /api/cinemas", authed(listCinemas))
		mux.HandleFunc("POST /api/cinemas", authed(createCinema))
		mux.HandleFunc("GET /api/cinemas/{id}", authed(getCinema))
		mux.HandleFunc("PUT /api/cinemas/{id}", authed(updateCinema))
		mux.HandleFunc("DELETE /api/cinemas/{id}", authed(removeCinema))
		mux.HandleFunc("POST /api/cinemas/{id}/restore", authed(restoreCinema))
		mux.HandleFunc("POST /api/cinemas/{id}/seats", authed(addSeat))
		mux.HandleFunc("DELETE /api/cinemas/{id}/seats/{seat}", authed(removeSeat))
		mux.HandleFunc("POST /api/cinemas/{id}/seats/{seat}/restore", authed(restoreSeat))

		mux.HandleFunc("GET /api/tags", authed(listTags))
		mux.HandleFunc("POST /api/tags", authed(createTag))
		mux.HandleFunc("GET /api/tags/taste", authed(listTaste))
		mux.HandleFunc("PUT /api/tags/{id}/taste", authed(setTaste))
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
		if err := today.Settle(r.Context(), client, time.Now()); err != nil {
			httpx.WriteError(w, r, err)
			return
		}
		tidyUp(r.Context(), client)
		fn(w, r, client, partner)
	}
}
