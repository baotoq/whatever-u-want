package quickadd

import (
	"context"
	"log/slog"
	"time"
	"unicode/utf8"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/tag"
	"github.com/baotoq/whatever-u-want/internal/mapslink"
	"github.com/baotoq/whatever-u-want/internal/photos"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/tiktoklink"
)

const maxNote = 1000

const (
	ReasonNoLink      = "no_link"
	ReasonNotOnePlace = "not_one_place"
	ReasonUnreachable = "unreachable"
)

type Deps struct {
	Maps   func(ctx context.Context, text string) (mapslink.Result, error)
	TikTok func(ctx context.Context, text string) (tiktoklink.Result, error)
	Cover  func(ctx context.Context, address string) ([]byte, error)
}

func NewDeps(client *ent.Client, maps mapslink.Deps, tiktok tiktoklink.Deps, partnerID int, now time.Time) Deps {
	return Deps{
		Maps: func(ctx context.Context, text string) (mapslink.Result, error) {
			return mapslink.Lookup(ctx, client, maps, partnerID, text, nil, now)
		},
		TikTok: func(ctx context.Context, text string) (tiktoklink.Result, error) {
			return tiktoklink.Lookup(ctx, client, tiktok, partnerID, text, nil, now)
		},
		Cover: photos.DownloadCover,
	}
}

type Result struct {
	Place       *places.Place      `json:"place"`
	GuessedName bool               `json:"guessedName"`
	Matches     []places.LinkMatch `json:"matches"`
	Reason      *string            `json:"reason"`
}

type found struct {
	input   places.CreateInput
	guessed bool
	cover   string
	matches []places.LinkMatch
	reason  string
}

func Add(ctx context.Context, client *ent.Client, deps Deps, partnerID int, text string, force bool, now time.Time) (Result, error) {
	f, err := read(ctx, client, deps, text)
	if err != nil {
		return Result{}, err
	}
	res := Result{Matches: []places.LinkMatch{}}
	if len(f.matches) > 0 && !force {
		res.Matches = f.matches
		return res, nil
	}
	if f.reason != "" {
		res.Reason = &f.reason
		return res, nil
	}

	var cover []byte
	if f.cover != "" {
		if cover, err = deps.Cover(ctx, f.cover); err != nil {
			slog.InfoContext(ctx, "no cover for a saved link", "error", err)
		}
	}
	saved, err := places.Create(ctx, client, partnerID, f.input, now)
	if err != nil {
		return Result{}, err
	}
	res.Place, res.GuessedName = saved, f.guessed
	if cover == nil {
		return res, nil
	}
	if err := photos.StoreCover(ctx, client, saved.ID, cover); err != nil {
		slog.WarnContext(ctx, "cover not stored", "place", saved.ID, "error", err)
		return res, nil
	}
	res.Place, err = places.Get(ctx, client, saved.ID.String(), now)
	return res, err
}

func read(ctx context.Context, client *ent.Client, deps Deps, text string) (found, error) {
	if _, ok := mapslink.Extract(text); ok {
		return readMaps(ctx, client, deps, text)
	}
	return readTikTok(ctx, deps, text)
}

func readMaps(ctx context.Context, client *ent.Client, deps Deps, text string) (found, error) {
	r, err := deps.Maps(ctx, text)
	if err != nil {
		return found{}, err
	}
	f := found{matches: r.Matches}
	switch {
	case r.Reason != nil && *r.Reason == mapslink.ReasonUnreachable:
		f.reason = ReasonUnreachable
	case r.Name == nil:
		f.reason = ReasonNotOnePlace
	default:
		existing, err := client.Tag.Query().Order(ent.Asc(tag.FieldNameKey)).Select(tag.FieldName).Strings(ctx)
		if err != nil {
			return found{}, err
		}
		tags, dishes := tiktoklink.FromName(*r.Name, existing)
		f.input = places.CreateInput{
			Name:        *r.Name,
			Area:        r.Area,
			Dishes:      &dishes,
			Tags:        tags,
			MapsURL:     r.Link,
			MapsPlaceID: r.MapsPlaceID,
			Position:    r.Position,
		}
	}
	return f, nil
}

func readTikTok(ctx context.Context, deps Deps, text string) (found, error) {
	r, err := deps.TikTok(ctx, text)
	if err != nil {
		return found{}, err
	}
	f := found{matches: r.Matches, cover: r.Cover}
	if r.Reason != nil {
		switch *r.Reason {
		case tiktoklink.ReasonNotTikTok:
			f.reason = ReasonNoLink
			return f, nil
		case tiktoklink.ReasonNotAPost:
			f.reason = ReasonNotOnePlace
			return f, nil
		case tiktoklink.ReasonUnreachable:
			f.reason = ReasonUnreachable
			return f, nil
		}
	}
	name := r.ProvisionalName
	if r.Name != nil {
		name = *r.Name
	}
	f.guessed = r.Name == nil
	note := noteWith(r.Caption, *r.Link)
	f.input = places.CreateInput{Name: name, Area: r.Area, Dishes: r.Dishes, Tags: r.Tags, Note: &note}
	return f, nil
}

func noteWith(caption *string, link string) string {
	if caption == nil {
		return link
	}
	return tiktoklink.Shorten(*caption, maxNote-utf8.RuneCountInString(link)-1) + "\n" + link
}
