package history

import (
	"cmp"
	"context"
	"slices"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/partner"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

const (
	monthLayout = "2006-01"
	topLimit    = 3
)

type Ranked struct {
	ID    *uuid.UUID `json:"id,omitempty"`
	Name  string     `json:"name"`
	Count int        `json:"count"`
}

type PartnerCount struct {
	auth.Partner
	Count int `json:"count"`
}

type Summary struct {
	Month        string         `json:"month"`
	FirstMonth   *string        `json:"firstMonth"`
	CurrentMonth string         `json:"currentMonth"`
	Total        int            `json:"total"`
	Places       int            `json:"places"`
	TopPlaces    []Ranked       `json:"topPlaces"`
	TopAreas     []Ranked       `json:"topAreas"`
	TopTags      []Ranked       `json:"topTags"`
	Partners     []PartnerCount `json:"partners"`
}

type summaryTag struct {
	Name string
	Key  string
}

type summaryRow struct {
	At        time.Time
	PartnerID int
	PlaceID   uuid.UUID
	PlaceName string
	PlaceKey  string
	Area      string
	AreaKey   string
	Tags      []summaryTag
}

func monthRange(month string) (time.Time, time.Time, bool) {
	start, err := time.ParseInLocation(monthLayout, month, places.Vietnam)
	if err != nil {
		return time.Time{}, time.Time{}, false
	}
	return start, start.AddDate(0, 1, 0), true
}

func MonthSummary(ctx context.Context, client *ent.Client, month string, now time.Time) (Summary, error) {
	current := now.In(places.Vietnam).Format(monthLayout)
	if month == "" {
		month = current
	}
	start, end, ok := monthRange(month)
	if !ok || month > current {
		return Summary{}, httpx.FieldErrors{"month": "invalid"}
	}

	picks, err := client.Pick.Query().
		Where(pick.PickedAtGTE(start), pick.PickedAtLT(end)).
		WithPlace(func(pq *ent.PlaceQuery) { pq.WithTags() }).
		Order(ent.Desc(pick.FieldPickedAt), ent.Desc(pick.FieldID)).
		All(ctx)
	if err != nil {
		return Summary{}, err
	}
	partners, err := client.Partner.Query().Order(ent.Asc(partner.FieldID)).All(ctx)
	if err != nil {
		return Summary{}, err
	}
	first, err := client.Pick.Query().Order(ent.Asc(pick.FieldPickedAt)).First(ctx)
	if err != nil && !ent.IsNotFound(err) {
		return Summary{}, err
	}

	rows := make([]summaryRow, 0, len(picks))
	for _, p := range picks {
		pl := p.Edges.Place
		row := summaryRow{
			At: p.PickedAt, PartnerID: p.PickedBy,
			PlaceID: pl.ID, PlaceName: pl.Name, PlaceKey: pl.NameKey,
			Area: pl.Area, AreaKey: pl.AreaKey,
		}
		for _, t := range pl.Edges.Tags {
			row.Tags = append(row.Tags, summaryTag{Name: t.Name, Key: t.NameKey})
		}
		rows = append(rows, row)
	}
	who := make([]auth.Partner, 0, len(partners))
	for _, p := range partners {
		who = append(who, auth.Partner{ID: p.ID, DisplayName: p.DisplayName})
	}

	out := summarize(rows, who)
	out.Month = month
	out.CurrentMonth = current
	if first != nil {
		m := first.PickedAt.In(places.Vietnam).Format(monthLayout)
		out.FirstMonth = &m
	}
	return out, nil
}

type tally struct {
	id     *uuid.UUID
	name   string
	key    string
	count  int
	latest time.Time
}

func summarize(rows []summaryRow, partners []auth.Partner) Summary {
	placeTally := map[uuid.UUID]*tally{}
	areaTally := map[string]*tally{}
	tagTally := map[string]*tally{}
	byPartner := map[int]int{}

	for _, r := range rows {
		byPartner[r.PartnerID]++

		t, ok := placeTally[r.PlaceID]
		if !ok {
			id := r.PlaceID
			t = &tally{id: &id, name: r.PlaceName, key: r.PlaceKey}
			placeTally[r.PlaceID] = t
		}
		t.count++

		if r.AreaKey != "" {
			a, ok := areaTally[r.AreaKey]
			if !ok {
				a = &tally{key: r.AreaKey}
				areaTally[r.AreaKey] = a
			}
			a.count++
			if !r.At.Before(a.latest) {
				a.latest = r.At
				a.name = r.Area
			}
		}

		for _, tag := range r.Tags {
			g, ok := tagTally[tag.Key]
			if !ok {
				g = &tally{name: tag.Name, key: tag.Key}
				tagTally[tag.Key] = g
			}
			g.count++
		}
	}

	out := Summary{
		Total:     len(rows),
		Places:    len(placeTally),
		TopPlaces: top(placeTally),
		TopAreas:  top(areaTally),
		TopTags:   top(tagTally),
		Partners:  make([]PartnerCount, 0, len(partners)),
	}
	for _, p := range partners {
		out.Partners = append(out.Partners, PartnerCount{Partner: p, Count: byPartner[p.ID]})
	}
	return out
}

func top[K comparable](tallies map[K]*tally) []Ranked {
	list := make([]*tally, 0, len(tallies))
	for _, t := range tallies {
		list = append(list, t)
	}
	slices.SortFunc(list, func(a, b *tally) int {
		return cmp.Or(cmp.Compare(b.count, a.count), cmp.Compare(a.key, b.key))
	})
	ranked := make([]Ranked, 0, topLimit)
	for _, t := range list[:min(len(list), topLimit)] {
		ranked = append(ranked, Ranked{ID: t.id, Name: t.name, Count: t.count})
	}
	return ranked
}
