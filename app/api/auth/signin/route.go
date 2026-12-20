package route

import (
	"errors"
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/db"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

type signInRequest struct {
	Passcode string `json:"passcode"`
}

func POST(w http.ResponseWriter, r *http.Request) {
	var req signInRequest
	if !httpx.DecodeJSON(w, r, &req) {
		return
	}
	client, err := db.Client()
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}

	token, expires, err := auth.SignIn(r.Context(), client, req.Passcode, time.Now())
	var locked auth.LockedError
	switch {
	case errors.As(err, &locked):
		httpx.WriteJSON(w, http.StatusTooManyRequests, map[string]any{
			"error":      "locked",
			"retryAfter": locked.RetryAfter.UTC().Format(time.RFC3339),
		})
	case errors.Is(err, auth.ErrInvalidCredentials):
		httpx.WriteJSON(w, http.StatusUnauthorized, httpx.ErrorBody{Error: "invalid_credentials"})
	case err != nil:
		httpx.WriteError(w, r, err)
	default:
		httpx.SetSessionCookie(w, r, token, expires)
		w.WriteHeader(http.StatusNoContent)
	}
}
