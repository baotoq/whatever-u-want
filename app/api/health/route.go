package route

import (
	"context"
	"log/slog"
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/internal/platform/db"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

func GET(w http.ResponseWriter, r *http.Request) {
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
