package api

import (
	"context"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strconv"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/photos"
	"github.com/baotoq/whatever-u-want/internal/platform/bucket"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

const maxPhotoBody = 1200 << 10

func readUpload(w http.ResponseWriter, r *http.Request) (up photos.Upload, ok bool) {
	r.Body = http.MaxBytesReader(w, r.Body, maxPhotoBody)
	if err := r.ParseMultipartForm(maxPhotoBody); err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			httpx.WriteJSON(w, http.StatusRequestEntityTooLarge, httpx.ErrorBody{Error: "too_large"})
			return up, false
		}
		httpx.WriteJSON(w, http.StatusBadRequest, httpx.ErrorBody{Error: "invalid_body"})
		return up, false
	}
	defer func() { _ = r.MultipartForm.RemoveAll() }()

	missing := httpx.FieldErrors{}
	for name, dst := range map[string]*[]byte{"large": &up.Large, "small": &up.Small} {
		f, _, err := r.FormFile(name)
		if err != nil {
			missing[name] = "required"
			continue
		}
		*dst, err = io.ReadAll(f)
		_ = f.Close()
		if err != nil {
			missing[name] = "invalid"
		}
	}
	if len(missing) > 0 {
		httpx.WriteError(w, r, missing)
		return up, false
	}
	return up, true
}

func savePhoto(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	up, ok := readUpload(w, r)
	if !ok {
		return
	}
	photo, err := photos.Save(r.Context(), client, bucket.FromEnv(), partner, r.PathValue("id"), up, time.Now())
	respondSaved(w, r, client, photo, err)
}

func addPlacePicture(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	up, ok := readUpload(w, r)
	if !ok {
		return
	}
	id, err := photos.AddToPlace(r.Context(), client, bucket.FromEnv(), partner, r.PathValue("id"), r.FormValue("key"), up, time.Now())
	respondSaved(w, r, client, map[string]any{"id": id}, err)
}

func removePlacePicture(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	err := photos.RemoveFromPlace(r.Context(), client, r.PathValue("id"), r.PathValue("picture"))
	purgePhotos(r.Context(), client)
	respond(w, r, http.StatusNoContent, nil, err)
}

func setPlaceCover(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	err := photos.SetCover(r.Context(), client, r.PathValue("id"), r.PathValue("picture"), time.Now())
	respond(w, r, http.StatusNoContent, nil, err)
}

func respondSaved(w http.ResponseWriter, r *http.Request, client *ent.Client, saved any, err error) {
	if errors.Is(err, photos.ErrStorageFull) {
		httpx.WriteJSON(w, http.StatusInsufficientStorage, httpx.ErrorBody{Error: "storage_full"})
		return
	}
	purgePhotos(r.Context(), client)
	respond(w, r, http.StatusOK, saved, err)
}

func removePhoto(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	err := photos.Remove(r.Context(), client, r.PathValue("id"))
	purgePhotos(r.Context(), client)
	respond(w, r, http.StatusNoContent, nil, err)
}

func purgePhotos(ctx context.Context, client *ent.Client) {
	if err := photos.Purge(ctx, client, bucket.FromEnv()); err != nil && ctx.Err() == nil {
		slog.WarnContext(ctx, "removed photos stay in the bucket for now", "error", err)
	}
}

func readPhoto(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	data, err := photos.Read(r.Context(), client, bucket.FromEnv(), r.PathValue("id"), r.URL.Query().Get("size") == "small")
	writeJPEG(w, r, data, err)
}

func readPicture(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	data, err := photos.ReadCover(r.Context(), client, r.PathValue("id"), r.URL.Query().Get("size") == "small")
	writeJPEG(w, r, data, err)
}

func writeJPEG(w http.ResponseWriter, r *http.Request, data []byte, err error) {
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	w.Header().Set("Content-Type", "image/jpeg")
	w.Header().Set("Content-Length", strconv.Itoa(len(data)))
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	if _, err := w.Write(data); err != nil {
		slog.WarnContext(r.Context(), "photo response interrupted", "error", err)
	}
}

func placePhotos(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	items, err := photos.ForPlace(r.Context(), client, r.PathValue("id"))
	respond(w, r, http.StatusOK, map[string]any{"items": items}, err)
}
