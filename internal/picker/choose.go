package picker

import (
	"math/rand/v2"

	"github.com/google/uuid"
)

const (
	normalWeight = 2
	recentWeight = 1
)

type Candidate struct {
	ID     uuid.UUID
	Recent bool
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
	if c.Recent {
		return recentWeight
	}
	return normalWeight
}
