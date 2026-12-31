package cinemas

import (
	"context"
	"errors"
	"maps"
	"slices"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

var t0 = time.Date(2026, 12, 31, 12, 0, 0, 0, time.UTC)

func setup(t *testing.T) *ent.Client {
	t.Helper()
	client := dbtest.New(t)
	for id, name := range []string{"Anh", "Em"} {
		client.Partner.Create().SetID(id + 1).SetDisplayName(name).SetPasscodeHash("unused").ExecX(context.Background())
	}
	return client
}

func create(t *testing.T, client *ent.Client, in Input, at time.Time) *Cinema {
	t.Helper()
	c, err := Create(context.Background(), client, 1, in, at)
	if err != nil {
		t.Fatalf("create %s: %v", in.Name, err)
	}
	return c
}

func names(t *testing.T, client *ent.Client) []string {
	t.Helper()
	list, err := List(context.Background(), client)
	if err != nil {
		t.Fatal(err)
	}
	var out []string
	for _, c := range list {
		out = append(out, c.Name)
	}
	return out
}

func TestTheCinemaUsedLastComesFirst(t *testing.T) {
	// Arrange
	client := setup(t)
	old := create(t, client, Input{Name: "CGV Vincom"}, t0)
	create(t, client, Input{Name: "Galaxy"}, t0.Add(time.Hour))
	before := names(t, client)

	// Act
	saved, err := AddSeat(context.Background(), client, 2, old.ID.String(), SeatInput{Room: " 3 ", RoomSize: "small", Row: "g", Numbers: []int{8, 7, 8}, Distance: "fine"}, t0.Add(2*time.Hour))

	// Assert
	if err != nil {
		t.Fatal(err)
	}
	if after := names(t, client); !slices.Equal(before, []string{"Galaxy", "CGV Vincom"}) || !slices.Equal(after, []string{"CGV Vincom", "Galaxy"}) {
		t.Errorf("before = %q, after = %q", before, after)
	}
	s := saved.Seats[0]
	if s.Room != "3" || s.Row != "G" || !slices.Equal(s.Numbers, []int{7, 8}) || s.By.DisplayName != "Em" || *s.RoomSize != "small" {
		t.Errorf("seat = %+v", s)
	}
}

func TestUpdateReplacesTheDescriptionAndKeepsTheSeats(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	c := create(t, client, Input{Name: "CGV", Traits: []string{"small"}, Note: "xa"}, t0)
	if _, err := AddSeat(ctx, client, 1, c.ID.String(), SeatInput{Row: "D", Distance: "too_close"}, t0); err != nil {
		t.Fatal(err)
	}

	// Act
	got, err := Update(ctx, client, 2, c.ID.String(), Input{Name: "  CGV   Aeon ", Area: "Tân Phú", Traits: []string{"nice", "big", "nice"}}, t0)

	// Assert
	if err != nil {
		t.Fatal(err)
	}
	if got.Name != "CGV Aeon" || got.Area != "Tân Phú" || got.Note != "" || !slices.Equal(got.Traits, []string{"big", "nice"}) || len(got.Seats) != 1 {
		t.Errorf("updated = %+v", got)
	}
}

func TestRemovingACinemaOrASeatCanBeUndone(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	c := create(t, client, Input{Name: "CGV"}, t0)
	id := c.ID.String()
	withSeat, err := AddSeat(ctx, client, 1, id, SeatInput{Row: "G", Distance: "fine"}, t0)
	if err != nil {
		t.Fatal(err)
	}
	seatID := withSeat.Seats[0].ID.String()
	other := create(t, client, Input{Name: "Galaxy"}, t0).ID.String()

	// Act
	without, err1 := RemoveSeat(ctx, client, id, seatID, t0)
	_, foreign := RestoreSeat(ctx, client, other, seatID)
	back, err2 := RestoreSeat(ctx, client, id, seatID)
	err3 := Remove(ctx, client, id, t0)
	_, gone := Get(ctx, client, id)
	_, changeGone := Update(ctx, client, 1, id, Input{Name: "x"}, t0)
	_, seatGone := AddSeat(ctx, client, 1, id, SeatInput{Row: "G", Distance: "fine"}, t0)
	restored, err4 := Restore(ctx, client, id)

	// Assert
	if err := errors.Join(err1, err2, err3, err4); err != nil {
		t.Fatal(err)
	}
	if len(without.Seats) != 0 || len(without.Advice) != 0 || len(back.Seats) != 1 || len(restored.Seats) != 1 {
		t.Errorf("seats: %d removed, %d back, %d restored", len(without.Seats), len(back.Seats), len(restored.Seats))
	}
	for name, err := range map[string]error{"foreign": foreign, "get": gone, "update": changeGone, "seat": seatGone} {
		if !errors.Is(err, httpx.ErrNotFound) {
			t.Errorf("%s = %v, want not found", name, err)
		}
	}
}

func TestInvalidInputIsRefusedByField(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := create(t, client, Input{Name: "CGV"}, t0).ID.String()

	// Act
	_, cinemaErr := Create(ctx, client, 1, Input{Name: " ", MapsURL: "javascript:alert(1)", Traits: []string{"haunted"}}, t0)
	_, seatErr := AddSeat(ctx, client, 1, id, SeatInput{RoomSize: "huge", Row: "7", Numbers: []int{0}, Distance: "?"}, t0)
	_, missing := AddSeat(ctx, client, 1, uuid.NewString(), SeatInput{Row: "G", Distance: "fine"}, t0)

	// Assert
	var got httpx.FieldErrors
	if !errors.As(cinemaErr, &got) || !maps.Equal(got, httpx.FieldErrors{"name": "required", "mapsUrl": "invalid", "traits": "invalid"}) {
		t.Errorf("cinema = %v", cinemaErr)
	}
	got = nil
	if !errors.As(seatErr, &got) || !maps.Equal(got, httpx.FieldErrors{"roomSize": "invalid", "row": "invalid", "numbers": "invalid", "distance": "invalid"}) {
		t.Errorf("seat = %v", seatErr)
	}
	if !errors.Is(missing, httpx.ErrNotFound) {
		t.Errorf("missing cinema = %v", missing)
	}
}
