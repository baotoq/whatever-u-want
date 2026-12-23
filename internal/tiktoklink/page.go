package tiktoklink

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strings"

	"github.com/baotoq/whatever-u-want/internal/platform/redirect"
)

const maxPageBytes = 2 << 20

var errUnreadable = errors.New("tiktok page unreadable")

var (
	dataOpen  = []byte(`<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"`)
	dataClose = []byte(`</script>`)
)

type location struct {
	Name     string `json:"name"`
	Address  string `json:"address"`
	Category string `json:"category"`
}

type content struct {
	Lines    []string
	Location location
	Cover    string
}

type PageReader struct {
	Client *http.Client
}

func NewPageReader() *PageReader {
	return &PageReader{Client: &http.Client{CheckRedirect: redirect.Never}}
}

func (r *PageReader) Read(ctx context.Context, pageURL string) (content, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, pageURL, nil)
	if err != nil {
		return content{}, errUnreadable
	}
	req.Header.Set("User-Agent", redirect.UserAgent)
	resp, err := r.Client.Do(req)
	if err != nil {
		return content{}, errUnreadable
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return content{}, errUnreadable
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, maxPageBytes+1))
	if err != nil || len(body) > maxPageBytes {
		return content{}, errUnreadable
	}
	return parsePage(body)
}

func parsePage(body []byte) (content, error) {
	_, rest, ok := bytes.Cut(body, dataOpen)
	if !ok {
		return content{}, errUnreadable
	}
	_, rest, _ = bytes.Cut(rest, []byte(">"))
	raw, _, ok := bytes.Cut(rest, dataClose)
	if !ok {
		return content{}, errUnreadable
	}
	var data struct {
		Scope struct {
			Detail *struct {
				StatusCode int `json:"statusCode"`
				ItemInfo   struct {
					Item struct {
						ID       string `json:"id"`
						Desc     string `json:"desc"`
						Contents []struct {
							Desc string `json:"desc"`
						} `json:"contents"`
						Location location `json:"poi"`
						Video    struct {
							Cover string `json:"originCover"`
						} `json:"video"`
					} `json:"itemStruct"`
				} `json:"itemInfo"`
			} `json:"webapp.video-detail"`
		} `json:"__DEFAULT_SCOPE__"`
	}
	if err := json.Unmarshal(raw, &data); err != nil {
		return content{}, errUnreadable
	}
	detail := data.Scope.Detail
	if detail == nil || detail.StatusCode != 0 || detail.ItemInfo.Item.ID == "" {
		return content{}, errUnreadable
	}

	item := detail.ItemInfo.Item
	out := content{Location: item.Location, Cover: item.Video.Cover}
	for _, c := range item.Contents {
		out.Lines = append(out.Lines, strings.TrimSpace(c.Desc))
	}
	if strings.TrimSpace(strings.Join(out.Lines, "")) == "" {
		out.Lines = strings.Split(strings.TrimSpace(item.Desc), "\n")
	}
	return out, nil
}
