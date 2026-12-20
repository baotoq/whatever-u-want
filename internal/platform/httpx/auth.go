package httpx

import (
	"errors"
	"net"
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/db"
)

const SessionCookie = "wuw_session"

func RequirePartner(w http.ResponseWriter, r *http.Request) (*ent.Client, auth.Partner, bool) {
	client, session, ok := RequireSession(w, r)
	return client, session.Partner, ok
}

func RequireSession(w http.ResponseWriter, r *http.Request) (*ent.Client, auth.Authenticated, bool) {
	client, err := db.Client()
	if err != nil {
		WriteError(w, r, err)
		return nil, auth.Authenticated{}, false
	}
	var token string
	if c, err := r.Cookie(SessionCookie); err == nil {
		token = c.Value
	}
	result, err := auth.Authenticate(r.Context(), client, token, time.Now())
	if errors.Is(err, auth.ErrUnauthenticated) {
		WriteJSON(w, http.StatusUnauthorized, ErrorBody{Error: "unauthenticated"})
		return nil, auth.Authenticated{}, false
	}
	if err != nil {
		WriteError(w, r, err)
		return nil, auth.Authenticated{}, false
	}
	if result.Refreshed {
		SetSessionCookie(w, r, token, result.ExpiresAt)
	}
	return client, result, true
}

func SessionToken(r *http.Request) string {
	if c, err := r.Cookie(SessionCookie); err == nil {
		return c.Value
	}
	return ""
}

func SetSessionCookie(w http.ResponseWriter, r *http.Request, token string, expires time.Time) {
	http.SetCookie(w, &http.Cookie{
		Name:     SessionCookie,
		Value:    token,
		Path:     "/",
		MaxAge:   int(time.Until(expires).Seconds()),
		HttpOnly: true,
		Secure:   !isLocalhost(r),
		SameSite: http.SameSiteLaxMode,
	})
}

func ClearSessionCookie(w http.ResponseWriter, r *http.Request) {
	http.SetCookie(w, &http.Cookie{
		Name:     SessionCookie,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		Secure:   !isLocalhost(r),
		SameSite: http.SameSiteLaxMode,
	})
}

func isLocalhost(r *http.Request) bool {
	host, _, err := net.SplitHostPort(r.Host)
	if err != nil {
		host = r.Host
	}
	return host == "localhost" || host == "127.0.0.1" || host == "::1"
}
