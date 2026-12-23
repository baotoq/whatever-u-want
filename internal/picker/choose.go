package picker

import (
	"math"
	"math/rand/v2"

	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/google/uuid"
)

const (
	normalWeight       = 16
	recentWeight       = 8
	longUnpickedWeight = 32

	leanFactor = 1.5
)

type Candidate struct {
	ID           uuid.UUID
	Recent       bool
	LongUnpicked bool
	Taste        places.Taste

	DaysTurnedDown int
	Lean           float64
}

func Choose(cands []Candidate, r *rand.Rand) (uuid.UUID, bool) {
	total := 0
	for _, c := range cands {
		total += weight(c)
	}
	if total == 0 {
		return uuid.Nil, false
	}
	n := r.IntN(total)
	for _, c := range cands {
		n -= weight(c)
		if n < 0 {
			return c.ID, true
		}
	}
	return uuid.Nil, false
}

func weight(c Candidate) int {
	w := baseWeight(c) * leanPercent(c)
	switch {
	case c.Taste.Disliked:
		w /= 2
	case c.Taste.Loved:
		w *= 2
	}
	switch {
	case c.DaysTurnedDown >= places.VeryOftenTurnedDown:
		return w / 4
	case c.DaysTurnedDown >= places.OftenTurnedDown:
		return w / 2
	default:
		return w
	}
}

func leanPercent(c Candidate) int {
	if c.Taste.Rated {
		return 100
	}
	return int(math.Round(100 * math.Pow(leanFactor, c.Lean)))
}

func baseWeight(c Candidate) int {
	switch {
	case c.Recent:
		return recentWeight
	case c.LongUnpicked:
		return longUnpickedWeight
	default:
		return normalWeight
	}
}
