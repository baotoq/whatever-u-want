package api

import (
	"io"
	"net/http"
	"regexp"
	"time"

	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

const (
	probeURL       = "https://www.tiktok.com/@bachuareview/video/7429266462394617106"
	probeUserAgent = "whatever-u-want/1.0 (+https://github.com/baotoq/whatever-u-want)"
)

var probeCaption = regexp.MustCompile(`"itemStruct":\{"id":"7429266462394617106","desc":"[^"]+"`)

func tiktokProbe(w http.ResponseWriter, r *http.Request) {
	client := &http.Client{
		Timeout:       8 * time.Second,
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}
	start := time.Now()
	out := map[string]any{"status": 0, "bytes": 0, "caption": false}
	req, _ := http.NewRequestWithContext(r.Context(), http.MethodGet, probeURL, nil)
	req.Header.Set("User-Agent", probeUserAgent)
	if resp, err := client.Do(req); err == nil {
		defer resp.Body.Close()
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 2<<20))
		out["status"], out["bytes"], out["caption"] = resp.StatusCode, len(body), probeCaption.Match(body)
	}
	out["ms"] = time.Since(start).Milliseconds()
	httpx.WriteJSON(w, http.StatusOK, out)
}
