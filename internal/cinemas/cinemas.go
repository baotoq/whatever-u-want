// Package cinemas keeps the cinemas a couple goes to and how their seats were.
package cinemas

import (
	"context"
	"fmt"
	"net/url"
	"regexp"
	"slices"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/cinema"
	"github.com/baotoq/whatever-u-want/ent/cinemaseat"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

const (
	maxName     = 120
	maxArea     = 60
	maxMapsURL  = 2000
	maxNote     = 1000
	maxRoom     = 20
	maxSeatNote = 300
	maxNumber   = 99
	maxNumbers  = 10
)

var (
	traits = []string{"big", "small", "nice", "ugly", "clean", "dirty", "soft_seats", "hard_seats", "big_screen", "good_sound", "cold", "crowded"}
	rowOK  = regexp.MustCompile(`^[A-Z]{1,2}$`)
)

type Cinema struct {
	ID        uuid.UUID    `json:"id"`
	Name      string       `json:"name"`
	Area      string       `json:"area"`
	MapsURL   string       `json:"mapsUrl"`
	Traits    []string     `json:"traits"`
	Note      string       `json:"note"`
	CreatedBy auth.Partner `json:"createdBy"`
	CreatedAt time.Time    `json:"createdAt"`
	Seats     []Seat       `json:"seats"`
	Advice    []Advice     `json:"advice"`
}

type Seat struct {
	ID       uuid.UUID    `json:"id"`
	Room     string       `json:"room"`
	RoomSize *string      `json:"roomSize"`
	Row      string       `json:"row"`
	Numbers  []int        `json:"numbers"`
	Distance string       `json:"distance"`
	OffSide  bool         `json:"offSide"`
	Note     string       `json:"note"`
	By       auth.Partner `json:"by"`
	At       time.Time    `json:"at"`
}

func (s Seat) good() bool {
	return s.Distance == string(cinemaseat.DistanceFine) && !s.OffSide
}

func (s Seat) spotKey() string {
	return fmt.Sprint(s.Row, s.Numbers)
}

type Input struct {
	Name    string   `json:"name"`
	Area    string   `json:"area"`
	MapsURL string   `json:"mapsUrl"`
	Traits  []string `json:"traits"`
	Note    string   `json:"note"`
}

type SeatInput struct {
	Room     string `json:"room"`
	RoomSize string `json:"roomSize"`
	Row      string `json:"row"`
	Numbers  []int  `json:"numbers"`
	Distance string `json:"distance"`
	OffSide  bool   `json:"offSide"`
	Note     string `json:"note"`
}

// List has the cinema they sat in last first.
func List(ctx context.Context, client *ent.Client) ([]Cinema, error) {
	rows, err := withEdges(client.Cinema.Query()).Where(cinema.RemovedAtIsNil()).All(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]Cinema, 0, len(rows))
	for _, row := range rows {
		out = append(out, toCinema(row))
	}
	slices.SortFunc(out, func(a, b Cinema) int {
		if c := b.lastUsed().Compare(a.lastUsed()); c != 0 {
			return c
		}
		return strings.Compare(b.ID.String(), a.ID.String())
	})
	return out, nil
}

func (c Cinema) lastUsed() time.Time {
	if len(c.Seats) > 0 && c.Seats[0].At.After(c.CreatedAt) {
		return c.Seats[0].At
	}
	return c.CreatedAt
}

func Get(ctx context.Context, client *ent.Client, rawID string) (*Cinema, error) {
	id, err := uuid.Parse(rawID)
	if err != nil {
		return nil, httpx.ErrNotFound
	}
	row, err := withEdges(client.Cinema.Query()).Where(cinema.ID(id), cinema.RemovedAtIsNil()).Only(ctx)
	if ent.IsNotFound(err) {
		return nil, httpx.ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	out := toCinema(row)
	return &out, nil
}

func Create(ctx context.Context, client *ent.Client, partnerID int, in Input, now time.Time) (*Cinema, error) {
	if err := in.clean(); err != nil {
		return nil, err
	}
	row, err := client.Cinema.Create().
		SetName(in.Name).SetArea(in.Area).SetMapsURL(in.MapsURL).SetTraits(in.Traits).SetNote(in.Note).
		SetCreatedBy(partnerID).SetCreatedAt(now).SetUpdatedBy(partnerID).SetUpdatedAt(now).
		Save(ctx)
	if err != nil {
		return nil, err
	}
	return Get(ctx, client, row.ID.String())
}

func Update(ctx context.Context, client *ent.Client, partnerID int, rawID string, in Input, now time.Time) (*Cinema, error) {
	if err := in.clean(); err != nil {
		return nil, err
	}
	id, err := uuid.Parse(rawID)
	if err != nil {
		return nil, httpx.ErrNotFound
	}
	changed, err := client.Cinema.Update().Where(cinema.ID(id), cinema.RemovedAtIsNil()).
		SetName(in.Name).SetArea(in.Area).SetMapsURL(in.MapsURL).SetTraits(in.Traits).SetNote(in.Note).
		SetUpdatedBy(partnerID).SetUpdatedAt(now).
		Save(ctx)
	if err != nil {
		return nil, err
	}
	if changed == 0 {
		return nil, httpx.ErrNotFound
	}
	return Get(ctx, client, rawID)
}

func Remove(ctx context.Context, client *ent.Client, rawID string, now time.Time) error {
	id, err := uuid.Parse(rawID)
	if err != nil {
		return httpx.ErrNotFound
	}
	return found(client.Cinema.Update().Where(cinema.ID(id), cinema.RemovedAtIsNil()).SetRemovedAt(now).Save(ctx))
}

func Restore(ctx context.Context, client *ent.Client, rawID string) (*Cinema, error) {
	id, err := uuid.Parse(rawID)
	if err != nil {
		return nil, httpx.ErrNotFound
	}
	if err := client.Cinema.Update().Where(cinema.ID(id)).ClearRemovedAt().Exec(ctx); err != nil {
		return nil, err
	}
	return Get(ctx, client, rawID)
}

func AddSeat(ctx context.Context, client *ent.Client, partnerID int, rawID string, in SeatInput, now time.Time) (*Cinema, error) {
	if err := in.clean(); err != nil {
		return nil, err
	}
	at, err := Get(ctx, client, rawID)
	if err != nil {
		return nil, err
	}
	create := client.CinemaSeat.Create().
		SetCinemaID(at.ID).SetRoom(in.Room).SetRow(in.Row).SetNumbers(in.Numbers).
		SetDistance(cinemaseat.Distance(in.Distance)).SetOffSide(in.OffSide).SetNote(in.Note).
		SetCreatedBy(partnerID).SetCreatedAt(now)
	if in.RoomSize != "" {
		create.SetRoomSize(cinemaseat.RoomSize(in.RoomSize))
	}
	if err := create.Exec(ctx); err != nil {
		return nil, err
	}
	return Get(ctx, client, rawID)
}

func RemoveSeat(ctx context.Context, client *ent.Client, rawID, rawSeatID string, now time.Time) (*Cinema, error) {
	return changeSeat(ctx, client, rawID, rawSeatID, func(u *ent.CinemaSeatUpdate) { u.SetRemovedAt(now) })
}

func RestoreSeat(ctx context.Context, client *ent.Client, rawID, rawSeatID string) (*Cinema, error) {
	return changeSeat(ctx, client, rawID, rawSeatID, func(u *ent.CinemaSeatUpdate) { u.ClearRemovedAt() })
}

func changeSeat(ctx context.Context, client *ent.Client, rawID, rawSeatID string, change func(*ent.CinemaSeatUpdate)) (*Cinema, error) {
	at, err := Get(ctx, client, rawID)
	if err != nil {
		return nil, err
	}
	seatID, err := uuid.Parse(rawSeatID)
	if err != nil {
		return nil, httpx.ErrNotFound
	}
	u := client.CinemaSeat.Update().Where(cinemaseat.ID(seatID), cinemaseat.CinemaID(at.ID))
	change(u)
	if err := found(u.Save(ctx)); err != nil {
		return nil, err
	}
	return Get(ctx, client, rawID)
}

func found(changed int, err error) error {
	if err == nil && changed == 0 {
		return httpx.ErrNotFound
	}
	return err
}

func (in *Input) clean() error {
	errs := httpx.FieldErrors{}
	in.Name = oneLine(in.Name)
	in.Area = oneLine(in.Area)
	in.MapsURL = strings.TrimSpace(in.MapsURL)
	in.Note = strings.TrimSpace(in.Note)
	if in.Name == "" {
		errs["name"] = "required"
	}
	checkLen(errs, "name", in.Name, maxName)
	checkLen(errs, "area", in.Area, maxArea)
	checkLen(errs, "note", in.Note, maxNote)
	checkLen(errs, "mapsUrl", in.MapsURL, maxMapsURL)
	if in.MapsURL != "" && errs["mapsUrl"] == "" {
		if u, err := url.Parse(in.MapsURL); err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
			errs["mapsUrl"] = "invalid"
		}
	}
	chosen := []string{}
	for _, trait := range traits {
		if slices.Contains(in.Traits, trait) {
			chosen = append(chosen, trait)
		}
	}
	if slices.ContainsFunc(in.Traits, func(t string) bool { return !slices.Contains(traits, t) }) {
		errs["traits"] = "invalid"
	}
	in.Traits = chosen
	return orNil(errs)
}

func (in *SeatInput) clean() error {
	errs := httpx.FieldErrors{}
	in.Room = oneLine(in.Room)
	in.Row = strings.ToUpper(strings.TrimSpace(in.Row))
	in.Note = strings.TrimSpace(in.Note)
	checkLen(errs, "room", in.Room, maxRoom)
	checkLen(errs, "note", in.Note, maxSeatNote)
	if in.RoomSize != "" && cinemaseat.RoomSizeValidator(cinemaseat.RoomSize(in.RoomSize)) != nil {
		errs["roomSize"] = "invalid"
	}
	if in.Row == "" {
		errs["row"] = "required"
	} else if !rowOK.MatchString(in.Row) {
		errs["row"] = "invalid"
	}
	if cinemaseat.DistanceValidator(cinemaseat.Distance(in.Distance)) != nil {
		errs["distance"] = "invalid"
	}
	numbers := append([]int{}, in.Numbers...)
	slices.Sort(numbers)
	in.Numbers = slices.Compact(numbers)
	if len(in.Numbers) > maxNumbers {
		errs["numbers"] = "too_many"
	} else if n := len(in.Numbers); n > 0 && (in.Numbers[0] < 1 || in.Numbers[n-1] > maxNumber) {
		errs["numbers"] = "invalid"
	}
	return orNil(errs)
}

func orNil(errs httpx.FieldErrors) error {
	if len(errs) == 0 {
		return nil
	}
	return errs
}

func oneLine(s string) string { return strings.Join(strings.Fields(s), " ") }

func checkLen(errs httpx.FieldErrors, field, value string, limit int) {
	if utf8.RuneCountInString(value) > limit {
		errs[field] = "too_long"
	}
}

func withEdges(q *ent.CinemaQuery) *ent.CinemaQuery {
	return q.WithCreator().WithSeats(func(q *ent.CinemaSeatQuery) {
		q.Where(cinemaseat.RemovedAtIsNil()).
			Order(ent.Desc(cinemaseat.FieldCreatedAt), ent.Desc(cinemaseat.FieldID)).
			WithCreator()
	})
}

func toCinema(c *ent.Cinema) Cinema {
	out := Cinema{
		ID: c.ID, Name: c.Name, Area: c.Area, MapsURL: c.MapsURL, Traits: c.Traits, Note: c.Note,
		CreatedBy: partnerRef(c.Edges.Creator), CreatedAt: c.CreatedAt.UTC(),
		Seats: make([]Seat, 0, len(c.Edges.Seats)),
	}
	for _, s := range c.Edges.Seats {
		seat := Seat{
			ID: s.ID, Room: s.Room, Row: s.Row, Numbers: s.Numbers, Distance: string(s.Distance), OffSide: s.OffSide,
			Note: s.Note, By: partnerRef(s.Edges.Creator), At: s.CreatedAt.UTC(),
		}
		if s.RoomSize != nil {
			size := string(*s.RoomSize)
			seat.RoomSize = &size
		}
		out.Seats = append(out.Seats, seat)
	}
	out.Advice = adviseRooms(out.Seats)
	return out
}

func partnerRef(p *ent.Partner) auth.Partner {
	if p == nil {
		return auth.Partner{}
	}
	return auth.Partner{ID: p.ID, DisplayName: p.DisplayName}
}
