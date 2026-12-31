package cinemas

import (
	"slices"

	"github.com/baotoq/whatever-u-want/ent/cinemaseat"
)

// Advice says what to book next time in one room, told from where the partners sat before.
type Advice struct {
	Room string  `json:"room"`
	Size *string `json:"size"`
	// Good are the seats to take again, newest first. The hints below are only set without one.
	Good []Spot `json:"good"`
	// FartherThan is a row that was too close to the screen, CloserThan one that was too far from it.
	FartherThan string `json:"fartherThan"`
	CloserThan  string `json:"closerThan"`
	Centre      bool   `json:"centre"`
}

type Spot struct {
	Row     string `json:"row"`
	Numbers []int  `json:"numbers"`
}

type opinion struct {
	spot    string
	partner int
}

// adviseRooms takes the seats newest first. Of one partner, only the latest opinion of a seat counts,
// and a seat is good when nobody's latest opinion of it is bad.
func adviseRooms(seats []Seat) []Advice {
	var rooms []string
	byRoom := map[string][]Seat{}
	for _, s := range seats {
		if _, seen := byRoom[s.Room]; !seen {
			rooms = append(rooms, s.Room)
		}
		byRoom[s.Room] = append(byRoom[s.Room], s)
	}
	out := make([]Advice, 0, len(rooms))
	for _, room := range rooms {
		out = append(out, adviseRoom(room, byRoom[room]))
	}
	return out
}

func adviseRoom(room string, seats []Seat) Advice {
	advice := Advice{Room: room, Good: []Spot{}}
	heard := map[opinion]bool{}
	disliked := map[string]bool{}
	var latest []Seat
	for _, s := range seats {
		if advice.Size == nil {
			advice.Size = s.RoomSize
		}
		o := opinion{s.spotKey(), s.By.ID}
		if heard[o] {
			continue
		}
		heard[o] = true
		latest = append(latest, s)
		if !s.good() {
			disliked[o.spot] = true
		}
	}

	for _, s := range latest {
		known := slices.ContainsFunc(advice.Good, func(g Spot) bool { return g.Row == s.Row && slices.Equal(g.Numbers, s.Numbers) })
		if !disliked[s.spotKey()] && !known {
			advice.Good = append(advice.Good, Spot{Row: s.Row, Numbers: s.Numbers})
		}
	}
	if len(advice.Good) > 0 {
		return advice
	}

	for _, s := range latest {
		switch cinemaseat.Distance(s.Distance) {
		case cinemaseat.DistanceTooClose:
			if advice.FartherThan == "" || fartherBack(s.Row, advice.FartherThan) {
				advice.FartherThan = s.Row
			}
		case cinemaseat.DistanceTooFar:
			if advice.CloserThan == "" || fartherBack(advice.CloserThan, s.Row) {
				advice.CloserThan = s.Row
			}
		}
		advice.Centre = advice.Centre || s.OffSide
	}
	// They disagree, or the rows are not lettered from the screen: the newest opinion decides.
	if advice.FartherThan != "" && advice.CloserThan != "" && !fartherBack(advice.CloserThan, advice.FartherThan) {
		for _, s := range latest {
			if s.Distance == string(cinemaseat.DistanceTooClose) {
				advice.FartherThan, advice.CloserThan = s.Row, ""
				break
			}
			if s.Distance == string(cinemaseat.DistanceTooFar) {
				advice.FartherThan, advice.CloserThan = "", s.Row
				break
			}
		}
	}
	return advice
}

// fartherBack compares rows, which are lettered from the screen: A, B, ... Z, AA.
func fartherBack(a, b string) bool {
	if len(a) != len(b) {
		return len(a) > len(b)
	}
	return a > b
}
