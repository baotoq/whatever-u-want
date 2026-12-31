package cinemas

import (
	"fmt"
	"slices"
	"strings"
	"testing"

	"github.com/baotoq/whatever-u-want/internal/auth"
)

func seat(partner int, room, row string, number int, distance string) Seat {
	return Seat{Room: room, Row: row, Numbers: []int{number}, Distance: distance, By: auth.Partner{ID: partner}}
}

func offSide(s Seat) Seat {
	s.OffSide = true
	return s
}

func inWords(a Advice) string {
	var good []string
	for _, g := range a.Good {
		good = append(good, fmt.Sprint(g.Row, g.Numbers[0]))
	}
	return fmt.Sprintf("good=%s farther=%s closer=%s centre=%t", strings.Join(good, ","), a.FartherThan, a.CloserThan, a.Centre)
}

func TestAdviceForOneRoom(t *testing.T) {
	// Newest first, as the seats are read.
	cases := map[string]struct {
		seats []Seat
		want  string
	}{
		"good seats, newest first, without hints": {
			[]Seat{seat(1, "", "G", 7, "fine"), seat(2, "", "B", 7, "too_close"), seat(1, "", "H", 8, "fine"), seat(2, "", "G", 7, "fine")},
			"good=G7,H8 farther= closer= centre=false",
		},
		"the row farthest back that was too close and the front one that was too far": {
			[]Seat{seat(1, "", "B", 5, "too_close"), seat(1, "", "D", 5, "too_close"), seat(1, "", "M", 5, "too_far"), seat(1, "", "K", 5, "too_far")},
			"good= farther=D closer=K centre=false",
		},
		"rows after Z": {
			[]Seat{seat(1, "", "AA", 5, "too_far"), seat(1, "", "C", 5, "too_close")},
			"good= farther=C closer=AA centre=false",
		},
		"a contradiction follows the newest": {
			[]Seat{seat(1, "", "F", 5, "too_far"), seat(2, "", "F", 6, "too_close")},
			"good= farther= closer=F centre=false",
		},
		"off to the side is not good even at the right distance": {
			[]Seat{offSide(seat(1, "", "G", 1, "fine"))},
			"good= farther= closer= centre=true",
		},
		"a partner can change their mind": {
			[]Seat{seat(1, "", "G", 7, "fine"), seat(1, "", "G", 7, "too_close")},
			"good=G7 farther= closer= centre=false",
		},
		"a seat one of them dislikes is not good": {
			[]Seat{seat(1, "", "G", 7, "fine"), seat(2, "", "G", 7, "too_close")},
			"good= farther=G closer= centre=false",
		},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			// Arrange, Act
			advice := adviseRooms(c.seats)

			// Assert
			if len(advice) != 1 || inWords(advice[0]) != c.want {
				t.Errorf("advice = %v, want %s", advice, c.want)
			}
		})
	}
}

func TestRoomsAreAdvisedApart(t *testing.T) {
	// Arrange
	small := "small"
	third := seat(1, "3", "C", 5, "too_close")
	third.RoomSize = &small
	seats := []Seat{seat(1, "5", "C", 5, "fine"), seat(2, "3", "C", 5, "too_close"), third}

	// Act
	advice := adviseRooms(seats)

	// Assert
	var got []string
	for _, a := range advice {
		got = append(got, a.Room+" "+inWords(a))
	}
	want := []string{"5 good=C5 farther= closer= centre=false", "3 good= farther=C closer= centre=false"}
	if !slices.Equal(got, want) {
		t.Fatalf("advice = %q, want %q", got, want)
	}
	if advice[1].Size == nil || *advice[1].Size != small || advice[0].Size != nil {
		t.Errorf("sizes = %v and %v, want none and small", advice[0].Size, advice[1].Size)
	}
}
