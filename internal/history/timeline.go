package history

import (
	"context"
	"encoding/base64"
	"fmt"
	"strings"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/photos"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

const PageSize = 30

type EntryPlace struct {
	ID         uuid.UUID `json:"id"`
	Name       string    `json:"name"`
	Area       string    `json:"area"`
	Status     string    `json:"status"`
	Removed    bool      `json:"removed"`
	Restorable bool      `json:"restorable"`
}

type Entry struct {
	ID       uuid.UUID     `json:"id"`
	At       time.Time     `json:"at"`
	By       auth.Partner  `json:"by"`
	AgreedAt *time.Time    `json:"agreedAt"`
	Meal     *pick.Meal    `json:"meal"`
	Day      string        `json:"day"`
	Place    EntryPlace    `json:"place"`
	Photo    *photos.Photo `json:"photo"`
}

type Page struct {
	Items []Entry `json:"items"`
	Next  *string `json:"next"`
	Today string  `json:"today"`
}

func vietnamDay(t time.Time) string {
	return t.In(places.Vietnam).Format(time.DateOnly)
}

func Timeline(ctx context.Context, client *ent.Client, before string, now time.Time) (Page, error) {
	q := client.Pick.Query()
	if before != "" {
		at, id, ok := decodeCursor(before)
		if !ok {
			return Page{}, httpx.FieldErrors{"before": "invalid"}
		}
		q = q.Where(pick.Or(
			pick.PickedAtLT(at),
			pick.And(pick.PickedAt(at), pick.IDLT(id)),
		))
	}
	rows, err := q.
		WithPlace().
		WithPicker().
		WithPhoto(photos.WithoutImages).
		Order(ent.Desc(pick.FieldPickedAt), ent.Desc(pick.FieldID)).
		Limit(PageSize + 1).
		All(ctx)
	if err != nil {
		return Page{}, err
	}

	page := Page{Items: make([]Entry, 0, min(len(rows), PageSize)), Today: vietnamDay(now)}
	if len(rows) > PageSize {
		rows = rows[:PageSize]
		last := rows[len(rows)-1]
		next := encodeCursor(last.PickedAt, last.ID)
		page.Next = &next
	}
	for _, row := range rows {
		page.Items = append(page.Items, toEntry(row, now))
	}
	return page, nil
}

func toEntry(row *ent.Pick, now time.Time) Entry {
	p := row.Edges.Place
	picker := row.Edges.Picker
	entry := Entry{
		ID:       row.ID,
		At:       row.PickedAt.UTC(),
		By:       auth.Partner{ID: picker.ID, DisplayName: picker.DisplayName},
		AgreedAt: row.AgreedAt,
		Meal:     row.Meal,
		Day:      vietnamDay(row.PickedAt),
		Place: EntryPlace{
			ID:         p.ID,
			Name:       p.Name,
			Area:       p.Area,
			Status:     string(p.Status),
			Removed:    p.RemovedAt != nil,
			Restorable: p.RemovedAt != nil && p.RemovedAt.After(now.Add(-places.RestoreWindow)),
		},
	}
	if row.Edges.Photo != nil {
		photo := photos.Describe(row.Edges.Photo, row.PickedAt)
		entry.Photo = &photo
	}
	return entry
}

func encodeCursor(at time.Time, id uuid.UUID) string {
	return base64.RawURLEncoding.EncodeToString(fmt.Appendf(nil, "%s|%s", at.UTC().Format(time.RFC3339Nano), id))
}

func decodeCursor(raw string) (time.Time, uuid.UUID, bool) {
	b, err := base64.RawURLEncoding.DecodeString(raw)
	if err != nil {
		return time.Time{}, uuid.Nil, false
	}
	rawAt, rawID, ok := strings.Cut(string(b), "|")
	if !ok {
		return time.Time{}, uuid.Nil, false
	}
	at, err := time.Parse(time.RFC3339Nano, rawAt)
	if err != nil {
		return time.Time{}, uuid.Nil, false
	}
	id, err := uuid.Parse(rawID)
	if err != nil {
		return time.Time{}, uuid.Nil, false
	}
	return at, id, true
}
