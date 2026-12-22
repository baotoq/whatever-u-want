package places

import (
	"context"
	"time"

	"entgo.io/ent/dialect/sql"
	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/google/uuid"
)

func TikTokMatches(ctx context.Context, client *ent.Client, postID string, except *uuid.UUID, now time.Time) ([]LinkMatch, error) {
	if postID == "" {
		return []LinkMatch{}, nil
	}
	pattern := `tiktok\.com/@[^/\s]*/(video|photo)/` + postID + `([^0-9]|$)`
	holdsPost := func(column string) *sql.Predicate {
		return sql.P(func(b *sql.Builder) { b.Ident(column).WriteString(" ~ ").Arg(pattern) })
	}
	samePost := func(s *sql.Selector) {
		s.Where(sql.Or(holdsPost(s.C(place.FieldMapsURL)), holdsPost(s.C(place.FieldNote))))
	}
	return linkMatches(ctx, client, samePost, except, now)
}
