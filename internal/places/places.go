package places

import (
	"context"
	"maps"
	"net/url"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/blacklistentry"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/predicate"
	"github.com/baotoq/whatever-u-want/ent/tag"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/tags"
	"github.com/baotoq/whatever-u-want/internal/textkey"
	"github.com/google/uuid"
)

const RestoreWindow = 30 * 24 * time.Hour

const (
	maxNameLen    = 120
	maxDishesLen  = 300
	maxAreaLen    = 60
	maxMapsURLLen = 2000
	maxNoteLen    = 1000
)

type CreateInput struct {
	// Kind is food when empty and cannot be changed later.
	Kind        string   `json:"kind"`
	Name        string   `json:"name"`
	Dishes      *string  `json:"dishes"`
	Area        *string  `json:"area"`
	PriceBand   *string  `json:"priceBand"`
	MapsURL     *string  `json:"mapsUrl"`
	MapsPlaceID *string  `json:"mapsPlaceId"`
	Note        *string  `json:"note"`
	Tags        []string `json:"tags"`
	Position    *Point   `json:"position"`

	Branches []BranchInput `json:"branches"`

	// KeepTags is set when a partner took the found tags off, so that they are not filled in again.
	KeepTags bool `json:"-"`
}

type BlacklistInfo struct {
	By             auth.Partner `json:"by"`
	At             time.Time    `json:"at"`
	Reason         string       `json:"reason"`
	PreviousStatus string       `json:"previousStatus"`
}

type PickRef struct {
	By auth.Partner `json:"by"`
	At time.Time    `json:"at"`
}

type Place struct {
	ID           uuid.UUID      `json:"id"`
	Kind         string         `json:"kind"`
	Name         string         `json:"name"`
	Dishes       string         `json:"dishes"`
	Area         string         `json:"area"`
	PriceBand    *string        `json:"priceBand"`
	MapsURL      string         `json:"mapsUrl"`
	Note         string         `json:"note"`
	Status       string         `json:"status"`
	Regular      bool           `json:"regular"`
	Tags         []tags.Tag     `json:"tags"`
	Blacklist    *BlacklistInfo `json:"blacklist"`
	CreatedBy    auth.Partner   `json:"createdBy"`
	CreatedAt    time.Time      `json:"createdAt"`
	UpdatedBy    auth.Partner   `json:"updatedBy"`
	UpdatedAt    time.Time      `json:"updatedAt"`
	RemovedAt    *time.Time     `json:"removedAt"`
	LastPick     *PickRef       `json:"lastPick"`
	LongUnpicked *Gap           `json:"longUnpicked"`
	Position     *Position      `json:"position"`
	Branches     []Branch       `json:"branches"`
	Ratings      []Rating       `json:"ratings"`
	Picture      *string        `json:"picture"`
	OwnPictures  []string       `json:"ownPictures"`
	AutoFilled   []string       `json:"autoFilled"`

	TurnedDownOften *int `json:"turnedDownOften"`
}

type Duplicate struct {
	ID        uuid.UUID  `json:"id"`
	Name      string     `json:"name"`
	Status    string     `json:"status"`
	RemovedAt *time.Time `json:"removedAt"`
}

type fields struct {
	kind                                           place.Kind
	name, dishes, area, mapsURL, mapsPlaceID, note string
	priceBand                                      *place.PriceBand
	linkPoint                                      *Point
}

func Create(ctx context.Context, client *ent.Client, partnerID int, in CreateInput, now time.Time) (*Place, error) {
	f, err := validate(in)
	if err != nil {
		return nil, err
	}
	branches, err := validateBranches(in.Branches, f)
	if err != nil {
		return nil, err
	}

	tx, err := client.Tx(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

	linked, err := tags.EnsureByNames(ctx, tx.Client(), tag.Kind(f.kind), in.Tags)
	if err != nil {
		return nil, err
	}
	pos := positionFromLink(f, "")
	tagsFill := place.TagsFillOpen
	if in.KeepTags {
		tagsFill = place.TagsFillClosed
	}
	created, err := tx.Place.Create().
		SetKind(f.kind).
		SetName(f.name).
		SetNameKey(textkey.Fold(f.name)).
		SetDishes(f.dishes).
		SetDishesKey(textkey.Fold(f.dishes)).
		SetArea(f.area).
		SetAreaKey(textkey.Fold(f.area)).
		SetNillablePriceBand(f.priceBand).
		SetMapsURL(f.mapsURL).
		SetMapsPlaceID(f.mapsPlaceID).
		SetNote(f.note).
		SetCreatedBy(partnerID).
		SetCreatedAt(now).
		SetUpdatedBy(partnerID).
		SetUpdatedAt(now).
		SetNillableLat(pos.lat).
		SetNillableLng(pos.lng).
		SetNillablePositionSource(pos.source).
		AddTags(linked...).
		SetTagsFill(tagsFill).
		Save(ctx)
	if err != nil {
		return nil, err
	}
	if err := replaceBranches(ctx, tx, created.ID, branches); err != nil {
		return nil, err
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return get(ctx, client, created.ID, now)
}

func Get(ctx context.Context, client *ent.Client, rawID string, now time.Time) (*Place, error) {
	id, err := uuid.Parse(rawID)
	if err != nil {
		return nil, httpx.ErrNotFound
	}
	return get(ctx, client, id, now)
}

func CheckName(ctx context.Context, client *ent.Client, kind place.Kind, name string, now time.Time) ([]Duplicate, error) {
	key := textkey.Fold(name)
	duplicates := []Duplicate{}
	if key == "" {
		return duplicates, nil
	}
	rows, err := client.Place.Query().
		Where(place.KindEQ(kind), place.NameKey(key), notHidden(now)).
		Order(ent.Desc(place.FieldCreatedAt)).
		All(ctx)
	if err != nil {
		return nil, err
	}
	for _, p := range rows {
		duplicates = append(duplicates, Duplicate{ID: p.ID, Name: p.Name, Status: string(p.Status), RemovedAt: utc(p.RemovedAt)})
	}
	return duplicates, nil
}

func get(ctx context.Context, client *ent.Client, id uuid.UUID, now time.Time) (*Place, error) {
	p, err := withEdges(client.Place.Query()).
		WithPicks(func(pq *ent.PickQuery) {
			pq.Where(notReplaced).Order(ent.Desc(pick.FieldPickedAt)).Limit(1).WithPicker()
		}).
		Where(place.ID(id), notHidden(now)).
		Only(ctx)
	if ent.IsNotFound(err) {
		return nil, httpx.ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	out := toPlace(p)
	if p.RemovedAt == nil {
		var last *time.Time
		if out.LastPick != nil {
			last = &out.LastPick.At
		}
		if p.Kind == place.KindFood {
			out.LongUnpicked = LongUnpicked(p.Status, last, p.CreatedAt, now)
		}
		days, err := DaysTurnedDown(ctx, client, []uuid.UUID{p.ID}, now)
		if err != nil {
			return nil, err
		}
		if n := days[p.ID]; n >= OftenTurnedDown {
			out.TurnedDownOften = &n
		}
	}
	one := []Place{out}
	if err := addPictures(ctx, client, one); err != nil {
		return nil, err
	}
	return &one[0], nil
}

func notHidden(now time.Time) predicate.Place {
	return place.Or(place.RemovedAtIsNil(), place.RemovedAtGT(now.Add(-RestoreWindow)))
}

func withEdges(q *ent.PlaceQuery) *ent.PlaceQuery {
	return q.
		WithCreator().
		WithUpdater().
		WithPositioner().
		WithRatings(WithRatings).
		WithBranches(WithBranches).
		WithTags(func(tq *ent.TagQuery) { tq.Order(ent.Asc(tag.FieldNameKey)) }).
		WithBlacklistEntries(func(bq *ent.BlacklistEntryQuery) {
			bq.Where(blacklistentry.RestoredAtIsNil()).WithBlacklister()
		})
}

func validate(in CreateInput) (fields, error) {
	errs := httpx.FieldErrors{}
	var f fields

	kind, err := ParseKind(in.Kind)
	if err != nil {
		errs["kind"] = "invalid"
	}
	f.kind = kind
	f.name = strings.Join(strings.Fields(in.Name), " ")
	if f.name == "" {
		errs["name"] = "required"
	}
	f.dishes = trimmed(in.Dishes)
	f.area = strings.Join(strings.Fields(deref(in.Area)), " ")
	f.note = trimmed(in.Note)

	checkLen(errs, "name", f.name, maxNameLen)
	checkLen(errs, "dishes", f.dishes, maxDishesLen)
	checkLen(errs, "area", f.area, maxAreaLen)
	checkLen(errs, "note", f.note, maxNoteLen)

	maps.Copy(errs, f.readLink(deref(in.MapsURL), trimmed(in.MapsPlaceID), in.Position))
	for _, raw := range in.Tags {
		if _, _, code := tags.NormalizeName(raw); code != "" {
			errs["tags"] = code
			break
		}
	}
	if band := trimmed(in.PriceBand); band != "" {
		pb := place.PriceBand(band)
		if place.PriceBandValidator(pb) != nil {
			errs["priceBand"] = "invalid"
		} else {
			f.priceBand = &pb
		}
	}

	if len(errs) > 0 {
		return fields{}, errs
	}
	return f, nil
}

func (f *fields) readLink(link, mapsPlaceID string, found *Point) httpx.FieldErrors {
	errs := httpx.FieldErrors{}
	f.mapsURL = strings.TrimSpace(link)
	checkLen(errs, "mapsUrl", f.mapsURL, maxMapsURLLen)
	if f.mapsURL != "" && errs["mapsUrl"] == "" && !isWebURL(f.mapsURL) {
		errs["mapsUrl"] = "invalid"
	}
	if mapsPlaceID != "" {
		id, ok := NormalizeMapsPlaceID(mapsPlaceID)
		if !ok {
			errs["mapsPlaceId"] = "invalid"
		}
		f.mapsPlaceID = id
	}
	if fromURL := MapsPlaceIDFromURL(f.mapsURL); fromURL != "" {
		f.mapsPlaceID = fromURL
	}
	if f.mapsURL == "" {
		f.mapsPlaceID = ""
	}
	f.linkPoint = pointFromURL(f.mapsURL)
	if f.linkPoint == nil && f.mapsURL != "" && found != nil {
		if !found.inVietnam() {
			errs["position"] = "invalid"
		}
		f.linkPoint = found
	}
	return errs
}

func checkLen(errs httpx.FieldErrors, field, value string, limit int) {
	if errs[field] == "" && utf8.RuneCountInString(value) > limit {
		errs[field] = "too_long"
	}
}

func isWebURL(raw string) bool {
	u, err := url.Parse(raw)
	if err != nil {
		return false
	}
	return (u.Scheme == "http" || u.Scheme == "https") && u.Host != ""
}

func trimmed(s *string) string {
	return strings.TrimSpace(deref(s))
}

func deref(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}

func utc(t *time.Time) *time.Time {
	if t == nil {
		return nil
	}
	u := t.UTC()
	return &u
}

func partnerRef(p *ent.Partner) auth.Partner {
	if p == nil {
		return auth.Partner{}
	}
	return auth.Partner{ID: p.ID, DisplayName: p.DisplayName}
}

func autoFilled(p *ent.Place) []string {
	out := []string{}
	if p.TagsFill == place.TagsFillFilled && len(p.Edges.Tags) > 0 {
		out = append(out, "tags")
	}
	if p.AreaFill == place.AreaFillFilled {
		out = append(out, "area")
	}
	return out
}

func toPlace(p *ent.Place) Place {
	out := Place{
		ID:        p.ID,
		Kind:      string(p.Kind),
		Name:      p.Name,
		Dishes:    p.Dishes,
		Area:      p.Area,
		MapsURL:   p.MapsURL,
		Note:      p.Note,
		Status:    string(p.Status),
		Regular:   p.Regular,
		Tags:      make([]tags.Tag, 0, len(p.Edges.Tags)),
		CreatedBy: partnerRef(p.Edges.Creator),
		CreatedAt: p.CreatedAt.UTC(),
		UpdatedBy: partnerRef(p.Edges.Updater),
		UpdatedAt: p.UpdatedAt.UTC(),
		RemovedAt: utc(p.RemovedAt),
		Position:  PositionOf(p),
		Ratings:   RatingsOf(p),
		Branches:  branchesOf(p),

		AutoFilled: autoFilled(p),
	}
	if p.PriceBand != nil {
		band := string(*p.PriceBand)
		out.PriceBand = &band
	}
	for _, t := range p.Edges.Tags {
		out.Tags = append(out.Tags, tags.Tag{ID: t.ID, Name: t.Name})
	}
	if p.Status == place.StatusBlacklisted && len(p.Edges.BlacklistEntries) > 0 {
		e := p.Edges.BlacklistEntries[0]
		out.Blacklist = &BlacklistInfo{
			By:             partnerRef(e.Edges.Blacklister),
			At:             e.BlacklistedAt.UTC(),
			Reason:         e.Reason,
			PreviousStatus: string(e.PreviousStatus),
		}
	}
	if len(p.Edges.Picks) > 0 {
		last := p.Edges.Picks[0]
		out.LastPick = &PickRef{By: partnerRef(last.Edges.Picker), At: last.PickedAt.UTC()}
	}
	return out
}
