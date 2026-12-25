package picker

import (
	"math"
	"math/rand/v2"
	"slices"

	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/google/uuid"
)

const (
	normalWeight       = 16
	recentWeight       = 8
	longUnpickedWeight = 32

	leanFactor = 1.5
	mealFactor = 1.5
)

type Candidate struct {
	ID           uuid.UUID
	Recent       bool
	LongUnpicked bool
	Taste        places.Taste

	DaysTurnedDown int
	Lean           float64

	SameAsLast   bool
	SameAsBefore bool
	SuitsMeal    int

	Treat bool
}

func toEatAt(cands []Candidate) []Candidate {
	meals := slices.DeleteFunc(slices.Clone(cands), func(c Candidate) bool { return c.Treat })
	if len(meals) == 0 {
		return cands
	}
	return meals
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
	w := baseWeight(c) * leanPercent(c) * percent(mealFactor, float64(c.SuitsMeal)) / 100
	switch {
	case c.Taste.Disliked:
		w /= 2
	case c.Taste.Loved:
		w *= 2
	}
	switch {
	case c.DaysTurnedDown >= places.VeryOftenTurnedDown:
		w /= 4
	case c.DaysTurnedDown >= places.OftenTurnedDown:
		w /= 2
	}
	switch {
	case c.SameAsLast:
		w /= 4
	case c.SameAsBefore:
		w /= 2
	}
	return w
}

func leanPercent(c Candidate) int {
	if c.Taste.Rated {
		return 100
	}
	return percent(leanFactor, c.Lean)
}

func percent(factor, exponent float64) int {
	return int(math.Round(100 * math.Pow(factor, exponent)))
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
