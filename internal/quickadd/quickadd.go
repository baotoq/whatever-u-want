package quickadd

import (
	"context"
	"log/slog"
	"slices"
	"time"
	"unicode/utf8"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/tag"
	"github.com/baotoq/whatever-u-want/internal/cinemas"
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
	Place       *places.Place
	GuessedName bool
	Matches     []places.LinkMatch
	Reason      *string
}

// Draft is what a link gives, before anything is saved.
type Draft struct {
	Place       *places.CreateInput `json:"place"`
	GuessedName bool                `json:"guessedName"`
	Cover       string              `json:"cover"`
	Suggestions []string            `json:"suggestions"`
	// ShopSuggestions are for when it turns out to be a place to shop at.
	ShopSuggestions []string           `json:"shopSuggestions"`
	Matches         []places.LinkMatch `json:"matches"`
	Cinemas         []cinemas.Match    `json:"cinemas"`
	Reason          *string            `json:"reason"`

	link, mapsPlaceID string
}

func Read(ctx context.Context, client *ent.Client, deps Deps, text string) (Draft, error) {
	d, err := read(ctx, client, deps, text)
	if err != nil {
		return Draft{}, err
	}
	d.Suggestions, d.ShopSuggestions = []string{}, []string{}
	if d.Cinemas, err = cinemas.SavedFrom(ctx, client, d.link, d.mapsPlaceID); err != nil {
		return Draft{}, err
	}
	if d.Matches == nil {
		d.Matches = []places.LinkMatch{}
	}
	if d.Place == nil {
		return d, nil
	}
	existing, err := tagNames(ctx, client, tag.KindFood)
	if err != nil {
		return Draft{}, err
	}
	shopping, err := tagNames(ctx, client, tag.KindShopping)
	if err != nil {
		return Draft{}, err
	}
	if d.Place.Tags == nil {
		d.Place.Tags = []string{}
	}
	d.Suggestions = suggest(commonTags, existing, d.Place.Tags)
	d.ShopSuggestions = suggest(commonShopTags, shopping, nil)
	return d, nil
}

func Save(ctx context.Context, client *ent.Client, deps Deps, partnerID int, in places.CreateInput, coverAddress string, now time.Time) (*places.Place, error) {
	var cover []byte
	if coverAddress != "" {
		var err error
		if cover, err = deps.Cover(ctx, coverAddress); err != nil {
			slog.InfoContext(ctx, "no cover for a saved link", "error", err)
		}
	}
	saved, err := places.Create(ctx, client, partnerID, in, now)
	if err != nil || cover == nil {
		return saved, err
	}
	if err := photos.StoreCover(ctx, client, saved.ID, cover); err != nil {
		slog.WarnContext(ctx, "cover not stored", "place", saved.ID, "error", err)
		return saved, nil
	}
	return places.Get(ctx, client, saved.ID.String(), now)
}

// Add reads and saves in one go, for the shortcut, which has no screen to ask on.
func Add(ctx context.Context, client *ent.Client, deps Deps, partnerID int, text string, now time.Time) (Result, error) {
	d, err := read(ctx, client, deps, text)
	if err != nil {
		return Result{}, err
	}
	// The shortcut saves places to eat at only; the same address may also be saved as a shop.
	d.Matches = slices.DeleteFunc(d.Matches, func(m places.LinkMatch) bool { return m.Kind != string(place.KindFood) })
	if len(d.Matches) > 0 || d.Place == nil {
		return Result{Matches: d.Matches, Reason: d.Reason}, nil
	}
	saved, err := Save(ctx, client, deps, partnerID, *d.Place, d.Cover, now)
	return Result{Place: saved, GuessedName: d.GuessedName}, err
}

func read(ctx context.Context, client *ent.Client, deps Deps, text string) (Draft, error) {
	if _, ok := mapslink.Extract(text); ok {
		return readMaps(ctx, client, deps, text)
	}
	return readTikTok(ctx, deps, text)
}

func readMaps(ctx context.Context, client *ent.Client, deps Deps, text string) (Draft, error) {
	r, err := deps.Maps(ctx, text)
	if err != nil {
		return Draft{}, err
	}
	d := Draft{Matches: r.Matches, link: deref(r.Link), mapsPlaceID: deref(r.MapsPlaceID)}
	switch {
	case r.Reason != nil && *r.Reason == mapslink.ReasonUnreachable:
		d.Reason = new(ReasonUnreachable)
	case r.Name == nil:
		d.Reason = new(ReasonNotOnePlace)
	default:
		existing, err := tagNames(ctx, client, tag.KindFood)
		if err != nil {
			return Draft{}, err
		}
		tags, dishes := tiktoklink.FromName(*r.Name, existing)
		d.Place = &places.CreateInput{
			Name:        *r.Name,
			Area:        r.Area,
			Dishes:      &dishes,
			Tags:        tags,
			MapsURL:     r.Link,
			MapsPlaceID: r.MapsPlaceID,
			Position:    r.Position,
		}
	}
	return d, nil
}

func readTikTok(ctx context.Context, deps Deps, text string) (Draft, error) {
	r, err := deps.TikTok(ctx, text)
	if err != nil {
		return Draft{}, err
	}
	d := Draft{Matches: r.Matches, Cover: r.Cover, link: deref(r.Link)}
	if r.Reason != nil {
		switch *r.Reason {
		case tiktoklink.ReasonNotTikTok:
			d.Reason = new(ReasonNoLink)
			return d, nil
		case tiktoklink.ReasonNotAPost:
			d.Reason = new(ReasonNotOnePlace)
			return d, nil
		case tiktoklink.ReasonUnreachable:
			d.Reason = new(ReasonUnreachable)
			return d, nil
		}
	}
	name := r.ProvisionalName
	if r.Name != nil {
		name = *r.Name
	}
	d.GuessedName = r.Name == nil
	note := noteWith(r.Caption, *r.Link)
	d.Place = &places.CreateInput{Name: name, Area: r.Area, Dishes: r.Dishes, Tags: r.Tags, Note: &note}
	return d, nil
}

func noteWith(caption *string, link string) string {
	if caption == nil {
		return link
	}
	return tiktoklink.Shorten(*caption, maxNote-utf8.RuneCountInString(link)-1) + "\n" + link
}

func deref(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}

func tagNames(ctx context.Context, client *ent.Client, kind tag.Kind) ([]string, error) {
	return client.Tag.Query().Where(tag.KindEQ(kind)).Order(ent.Asc(tag.FieldNameKey)).Select(tag.FieldName).Strings(ctx)
}
