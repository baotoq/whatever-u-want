package taste

import (
	"context"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/tag"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

const (
	window       = 180 * 24 * time.Hour
	maxPerPlace  = 3
	minSigns     = 6
	minPlaces    = 3
	clearLean    = 0.25
	verdictLiked = "more"
	verdictNot   = "less"
)

type Learned struct {
	TagID      uuid.UUID `json:"tagId"`
	Verdict    *string   `json:"verdict"`
	Meals      int       `json:"meals"`
	TurnedDown int       `json:"turnedDown"`
	Ignored    bool      `json:"ignored"`

	lean float64
}

type signs struct {
	meals, turnedDown, good, bad int
	tags                         []uuid.UUID
}

func (s signs) forIt() int     { return min(maxPerPlace, s.meals+s.good) }
func (s signs) againstIt() int { return min(maxPerPlace, s.turnedDown+s.bad) }

const readSigns = `
SELECT p.id,
	(SELECT count(*) FROM picks k WHERE k.place_id = p.id AND k.picked_at > $1 AND k.outcome IN ('marked', 'kept')),
	(SELECT count(*) FROM turn_downs t WHERE t.place_id = p.id AND t.turned_down_at > $1),
	(SELECT count(*) FROM ratings r WHERE r.place_id = p.id AND r.rated_at > $1 AND r.value = 'good'),
	(SELECT count(*) FROM ratings r WHERE r.place_id = p.id AND r.rated_at > $1 AND r.value = 'bad')
		+ (SELECT count(*) FROM blacklist_entries b WHERE b.place_id = p.id AND b.blacklisted_at > $1 AND b.restored_at IS NULL)
FROM places p
WHERE p.removed_at IS NULL AND p.kind = 'food'`

func Learn(ctx context.Context, client *ent.Client, now time.Time) ([]Learned, error) {
	learned, _, err := learn(ctx, client, now)
	return learned, err
}

func Leans(ctx context.Context, client *ent.Client, now time.Time) (map[uuid.UUID]float64, error) {
	learned, all, err := learn(ctx, client, now)
	if err != nil {
		return nil, err
	}
	byTag := map[uuid.UUID]float64{}
	for _, l := range learned {
		if l.Verdict != nil {
			byTag[l.TagID] = l.lean
		}
	}
	leans := map[uuid.UUID]float64{}
	for id, s := range all {
		sum, n := 0.0, 0
		for _, t := range s.tags {
			if lean, ok := byTag[t]; ok {
				sum += lean
				n++
			}
		}
		if n > 0 {
			leans[id] = sum / float64(n)
		}
	}
	return leans, nil
}

func Ignore(ctx context.Context, client *ent.Client, rawID string, ignored bool) error {
	id, err := uuid.Parse(rawID)
	if err != nil {
		return httpx.ErrNotFound
	}
	err = client.Tag.UpdateOneID(id).SetTasteIgnored(ignored).Exec(ctx)
	if ent.IsNotFound(err) {
		return httpx.ErrNotFound
	}
	return err
}

func learn(ctx context.Context, client *ent.Client, now time.Time) ([]Learned, map[uuid.UUID]*signs, error) {
	all, err := readAll(ctx, client, now.Add(-window))
	if err != nil {
		return nil, nil, err
	}
	tags, err := client.Tag.Query().Where(tag.KindEQ(tag.KindFood)).Order(ent.Asc(tag.FieldNameKey)).All(ctx)
	if err != nil {
		return nil, nil, err
	}

	net := 0
	tagged := map[uuid.UUID][]*signs{}
	for _, s := range all {
		net += s.forIt() - s.againstIt()
		for _, t := range s.tags {
			tagged[t] = append(tagged[t], s)
		}
	}
	average := float64(net) / float64(max(1, len(all)))

	learned := make([]Learned, 0, len(tags))
	for _, t := range tags {
		l := Learned{TagID: t.ID, Ignored: t.TasteIgnored}
		l.judge(tagged[t.ID], average)
		learned = append(learned, l)
	}
	return learned, all, nil
}

func (l *Learned) judge(places []*signs, average float64) {
	net, count, withSigns := 0, 0, 0
	for _, s := range places {
		l.Meals += s.meals
		l.TurnedDown += s.turnedDown
		net += s.forIt() - s.againstIt()
		if n := s.forIt() + s.againstIt(); n > 0 {
			count += n
			withSigns++
		}
	}
	if l.Ignored || count < minSigns || withSigns < minPlaces {
		return
	}
	l.lean = max(-1, min(1, float64(net)/float64(len(places))-average))
	verdict := verdictLiked
	switch {
	case l.lean <= -clearLean:
		verdict = verdictNot
	case l.lean < clearLean:
		return
	}
	l.Verdict = &verdict
}

func readAll(ctx context.Context, client *ent.Client, since time.Time) (map[uuid.UUID]*signs, error) {
	rows, err := client.QueryContext(ctx, readSigns, since)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	all := map[uuid.UUID]*signs{}
	for rows.Next() {
		var id uuid.UUID
		var s signs
		if err := rows.Scan(&id, &s.meals, &s.turnedDown, &s.good, &s.bad); err != nil {
			return nil, err
		}
		all[id] = &s
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	links, err := client.QueryContext(ctx, `SELECT place_id, tag_id FROM tag_places`)
	if err != nil {
		return nil, err
	}
	defer links.Close()
	for links.Next() {
		var placeID, tagID uuid.UUID
		if err := links.Scan(&placeID, &tagID); err != nil {
			return nil, err
		}
		if s := all[placeID]; s != nil {
			s.tags = append(s.tags, tagID)
		}
	}
	return all, links.Err()
}
