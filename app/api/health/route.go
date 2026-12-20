package route

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"time"

	"github.com/baotoq/whatever-u-want/internal/db"
)

func GET(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	w.Header().Set("Content-Type", "application/json")

	var version string
	pool, err := db.Pool(context.Background())
	if err == nil {
		err = pool.QueryRow(ctx, "select version()").Scan(&version)
	}
	if err != nil {
		slog.ErrorContext(ctx, "database health check failed", "error", err)
		w.WriteHeader(http.StatusServiceUnavailable)
		json.NewEncoder(w).Encode(map[string]string{"status": "unhealthy"})
		return
	}

	json.NewEncoder(w).Encode(map[string]string{"status": "ok", "postgres": version})
}
