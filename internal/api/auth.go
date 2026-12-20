package api

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/db"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

type signInRequest struct {
	Passcode string `json:"passcode"`
}

func health(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	conn, err := db.SQL()
	if err == nil {
		err = conn.PingContext(ctx)
	}
	if err != nil {
		slog.ErrorContext(ctx, "database health check failed", "error", err)
		httpx.WriteJSON(w, http.StatusServiceUnavailable, map[string]string{"status": "unhealthy"})
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func signIn(w http.ResponseWriter, r *http.Request) {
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

func signOut(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	if err := auth.SignOut(r.Context(), client, httpx.SessionToken(r)); err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	httpx.ClearSessionCookie(w, r)
	w.WriteHeader(http.StatusNoContent)
}

func me(w http.ResponseWriter, r *http.Request) {
	_, session, ok := httpx.RequireSession(w, r)
	if !ok {
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]any{"partner": session.Partner, "sessionExpiresAt": session.ExpiresAt.UTC()})
}
