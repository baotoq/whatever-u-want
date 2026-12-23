package photos

import (
	"context"
	"errors"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"entgo.io/ent/dialect/sql"
	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/placepicture"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/platform/redirect"
	"github.com/google/uuid"
)

const (
	maxCoverDownload = 1 << 20
	maxAllCovers     = 100 << 20
	coverTimeout     = 3 * time.Second
	coverHost        = ".tiktokcdn.com"
)

var errNoCover = errors.New("cover not available")

var coverClient = &http.Client{CheckRedirect: redirect.Never}

func isCoverAddress(raw string) bool {
	u, err := url.Parse(raw)
	return err == nil && u.Scheme == "https" && u.User == nil && u.Port() == "" &&
		strings.HasSuffix(strings.ToLower(u.Hostname()), coverHost)
}

func DownloadCover(ctx context.Context, address string) ([]byte, error) {
	if !isCoverAddress(address) {
		return nil, errNoCover
	}
	return download(ctx, coverClient, address)
}

func download(ctx context.Context, client *http.Client, address string) ([]byte, error) {
	ctx, cancel := context.WithTimeout(ctx, coverTimeout)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, address, nil)
	if err != nil {
		return nil, errNoCover
	}
	req.Header.Set("User-Agent", redirect.UserAgent)
	resp, err := client.Do(req)
	if err != nil {
		return nil, errNoCover
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, errNoCover
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, maxCoverDownload+1))
	if err != nil || len(data) > maxCoverDownload {
		return nil, errNoCover
	}
	return data, nil
}

func StoreCover(ctx context.Context, client *ent.Client, placeID uuid.UUID, raw []byte) error {
	large, err := reencode(raw, largeSide, maxLargeBytes)
	if err != nil {
		return err
	}
	small, err := shrink(raw, smallSide, maxSmallBytes)
	if err != nil {
		return err
	}
	var rows []struct {
		Total int `json:"total"`
	}
	err = client.PlacePicture.Query().
		Modify(func(s *sql.Selector) { s.Select("COALESCE(SUM(" + s.C(placepicture.FieldBytes) + "), 0) AS total") }).
		Scan(ctx, &rows)
	if err != nil {
		return err
	}
	size := len(large) + len(small)
	if rows[0].Total+size > maxAllCovers {
		return ErrStorageFull
	}
	return client.PlacePicture.Create().SetPlaceID(placeID).SetLarge(large).SetSmall(small).SetBytes(size).Exec(ctx)
}

func ReadCover(ctx context.Context, client *ent.Client, rawID string, small bool) ([]byte, error) {
	id, err := uuid.Parse(rawID)
	if err != nil {
		return nil, httpx.ErrNotFound
	}
	column := placepicture.FieldLarge
	if small {
		column = placepicture.FieldSmall
	}
	p, err := client.PlacePicture.Query().Where(placepicture.ID(id)).Select(placepicture.FieldID, column).Only(ctx)
	if ent.IsNotFound(err) {
		return nil, httpx.ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	if small {
		return p.Small, nil
	}
	return p.Large, nil
}
