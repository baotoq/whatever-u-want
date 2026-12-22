package picker

import (
	"math/rand/v2"

	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/google/uuid"
)

const (
	normalWeight       = 4
	recentWeight       = 2
	longUnpickedWeight = 8
)

type Candidate struct {
	ID           uuid.UUID
	Recent       bool
	LongUnpicked bool
	Taste        places.Taste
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
	w := baseWeight(c)
	switch {
	case c.Taste.Disliked:
		return w / 2
	case c.Taste.Loved:
		return w * 2
	default:
		return w
	}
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
