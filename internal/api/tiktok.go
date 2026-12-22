package api

import (
	"log/slog"
	"net/http"
	"sync"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/tiktoklink"
)

var tiktokDeps = sync.OnceValue(tiktoklink.NewDeps)

func lookupTikTokLink(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	text, editing, ok := decodeLookup(w, r)
	if !ok {
		return
	}
	res, err := tiktoklink.Lookup(r.Context(), client, tiktokDeps(), partner.ID, text, editing, time.Now())
	if writeQuotaExceeded(w, err) {
		return
	}
	if err == nil {
		slog.InfoContext(r.Context(), "tiktok lookup", "reason", deref(res.Reason), "tags", len(res.Tags),
			"dishes", res.Dishes != nil, "area", res.Area != nil, "name", res.Name != nil)
	}
	respond(w, r, http.StatusOK, res, err)
}
