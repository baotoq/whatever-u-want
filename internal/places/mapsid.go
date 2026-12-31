package places

import (
	"context"
	"net/url"
	"regexp"
	"strings"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/blacklistentry"
	"github.com/baotoq/whatever-u-want/ent/branch"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/predicate"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/google/uuid"
)

var (
	mapsPlaceIDPattern = regexp.MustCompile(`^0x[0-9a-f]{1,16}:0x[0-9a-f]{1,16}$`)
	mapsPlaceIDInURL   = regexp.MustCompile(`(?i)(?:[?&]ftid=|!1s)(0x[0-9a-f]{1,16}:0x[0-9a-f]{1,16})`)
)

type LinkMatch struct {
	ID        uuid.UUID       `json:"id"`
	Kind      string          `json:"kind"`
	Name      string          `json:"name"`
	Status    string          `json:"status"`
	RemovedAt *time.Time      `json:"removedAt"`
	Blacklist *MatchBlacklist `json:"blacklist,omitempty"`
}

type MatchBlacklist struct {
	By     auth.Partner `json:"by"`
	Reason string       `json:"reason"`
}

func NormalizeMapsPlaceID(raw string) (string, bool) {
	id := strings.ToLower(strings.TrimSpace(raw))
	return id, mapsPlaceIDPattern.MatchString(id)
}

func MapsPlaceIDFromURL(link string) string {
	if unescaped, err := url.QueryUnescape(link); err == nil {
		link = unescaped
	}
	m := mapsPlaceIDInURL.FindStringSubmatch(link)
	if m == nil {
		return ""
	}
	return strings.ToLower(m[1])
}

func MapsMatches(ctx context.Context, client *ent.Client, mapsPlaceID string, except *uuid.UUID, now time.Time) ([]LinkMatch, error) {
	if mapsPlaceID == "" {
		return []LinkMatch{}, nil
	}
	same := place.Or(place.MapsPlaceID(mapsPlaceID), place.HasBranchesWith(branch.MapsPlaceID(mapsPlaceID)))
	return linkMatches(ctx, client, same, except, now)
}

func linkMatches(ctx context.Context, client *ent.Client, same predicate.Place, except *uuid.UUID, now time.Time) ([]LinkMatch, error) {
	matches := []LinkMatch{}
	q := client.Place.Query().
		Where(same, notHidden(now)).
		WithBlacklistEntries(func(bq *ent.BlacklistEntryQuery) {
			bq.Where(blacklistentry.RestoredAtIsNil()).WithBlacklister()
		}).
		Order(ent.Desc(place.FieldCreatedAt))
	if except != nil {
		q.Where(place.IDNEQ(*except))
	}
	rows, err := q.All(ctx)
	if err != nil {
		return nil, err
	}
	for _, p := range rows {
		m := LinkMatch{ID: p.ID, Kind: string(p.Kind), Name: p.Name, Status: string(p.Status), RemovedAt: utc(p.RemovedAt)}
		if p.Status == place.StatusBlacklisted && len(p.Edges.BlacklistEntries) > 0 {
			e := p.Edges.BlacklistEntries[0]
			m.Blacklist = &MatchBlacklist{By: partnerRef(e.Edges.Blacklister), Reason: e.Reason}
		}
		matches = append(matches, m)
	}
	return matches, nil
}

func StoredMapsPlaceID(ctx context.Context, client *ent.Client, id uuid.UUID) (string, error) {
	return client.Place.Query().Where(place.ID(id)).Select(place.FieldMapsPlaceID).String(ctx)
}
