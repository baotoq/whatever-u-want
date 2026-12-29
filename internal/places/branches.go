package places

import (
	"context"
	"strings"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/branch"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/textkey"
	"github.com/google/uuid"
)

const maxBranches = 20

type BranchInput struct {
	ID          *string `json:"id"`
	Area        string  `json:"area"`
	MapsURL     string  `json:"mapsUrl"`
	MapsPlaceID *string `json:"mapsPlaceId"`
	Position    *Point  `json:"position"`
}

type Branch struct {
	ID       uuid.UUID `json:"id"`
	Area     string    `json:"area"`
	MapsURL  string    `json:"mapsUrl"`
	Position *Position `json:"position"`
}

// Spot is one address of a place: its first one or one of its branches.
type Spot struct {
	Area     string
	MapsURL  string
	Position *Position
}

func (p Place) Spots() []Spot {
	spots := []Spot{{Area: p.Area, MapsURL: p.MapsURL, Position: p.Position}}
	for _, b := range p.Branches {
		spots = append(spots, Spot{Area: b.Area, MapsURL: b.MapsURL, Position: b.Position})
	}
	return spots
}

// SpotsOf needs the branches of the place to be loaded, see WithBranches.
func SpotsOf(p *ent.Place) []Spot {
	return Place{Area: p.Area, MapsURL: p.MapsURL, Position: PositionOf(p), Branches: branchesOf(p)}.Spots()
}

func WithBranches(q *ent.BranchQuery) {
	q.Order(ent.Asc(branch.FieldSort))
}

type branchFields struct {
	id *string
	fields
}

func validateBranches(in []BranchInput, main fields) ([]branchFields, error) {
	if len(in) > maxBranches {
		return nil, httpx.FieldErrors{"branches": "too_many"}
	}
	errs := httpx.FieldErrors{}
	out := []branchFields{}
	seenURLs, seenIDs := map[string]bool{main.mapsURL: true}, map[string]bool{main.mapsPlaceID: true}
	for _, b := range in {
		f := fields{area: strings.Join(strings.Fields(b.Area), " ")}
		checkLen(errs, "branches", f.area, maxAreaLen)
		for _, problem := range f.readLink(b.MapsURL, trimmed(b.MapsPlaceID), b.Position) {
			errs["branches"] = problem
		}
		if f.area == "" && f.mapsURL == "" {
			continue
		}
		if f.mapsURL != "" && (seenURLs[f.mapsURL] || f.mapsPlaceID != "" && seenIDs[f.mapsPlaceID]) {
			errs["branches"] = "repeated"
		}
		seenURLs[f.mapsURL], seenIDs[f.mapsPlaceID] = true, true
		out = append(out, branchFields{id: b.ID, fields: f})
	}
	if len(errs) > 0 {
		return nil, errs
	}
	return out, nil
}

// replaceBranches keeps what is known about a branch whose link stays the same.
func replaceBranches(ctx context.Context, tx *ent.Tx, placeID uuid.UUID, next []branchFields) error {
	rows, err := tx.Branch.Query().Where(branch.PlaceID(placeID)).All(ctx)
	if err != nil {
		return err
	}
	before := make(map[string]*ent.Branch, len(rows))
	for _, b := range rows {
		before[b.ID.String()] = b
	}
	if _, err := tx.Branch.Delete().Where(branch.PlaceID(placeID)).Exec(ctx); err != nil {
		return err
	}
	for i, b := range next {
		create := tx.Branch.Create().SetPlaceID(placeID).SetSort(i)
		var old *ent.Branch
		if b.id != nil {
			if old = before[*b.id]; old != nil {
				create.SetID(old.ID)
				delete(before, *b.id)
			}
		}
		sameLink := old != nil && old.MapsURL == b.mapsURL
		if sameLink && b.mapsPlaceID == "" {
			b.mapsPlaceID = old.MapsPlaceID
		}
		if sameLink && b.linkPoint == nil && old.PositionSource != nil {
			create.SetNillableLat(old.Lat).SetNillableLng(old.Lng).SetNillablePositionSource(old.PositionSource)
		} else if pos := positionFromLink(b.fields, ""); pos.source != nil {
			create.SetNillableLat(pos.lat).SetNillableLng(pos.lng).SetPositionSource(branch.PositionSource(*pos.source))
		}
		err := create.
			SetArea(b.area).
			SetAreaKey(textkey.Fold(b.area)).
			SetMapsURL(b.mapsURL).
			SetMapsPlaceID(b.mapsPlaceID).
			Exec(ctx)
		if err != nil {
			return err
		}
	}
	return nil
}

func branchesOf(p *ent.Place) []Branch {
	out := make([]Branch, 0, len(p.Edges.Branches))
	for _, b := range p.Edges.Branches {
		item := Branch{ID: b.ID, Area: b.Area, MapsURL: b.MapsURL}
		if b.PositionSource != nil && b.Lat != nil && b.Lng != nil {
			item.Position = &Position{
				Point: Point{Lat: *b.Lat, Lng: *b.Lng},
				Exact: *b.PositionSource != branch.PositionSourcePlaceID,
			}
		}
		out = append(out, item)
	}
	return out
}
