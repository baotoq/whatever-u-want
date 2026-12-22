package picker

import (
	"math/rand/v2"
	"testing"

	"github.com/google/uuid"
)

const draws = 10_000

func candidates(n int, recent ...int) []Candidate {
	cands := make([]Candidate, n)
	for i := range cands {
		cands[i] = Candidate{ID: uuid.New()}
	}
	for _, i := range recent {
		cands[i].Recent = true
	}
	return cands
}

func countDraws(t *testing.T, cands []Candidate) map[uuid.UUID]int {
	t.Helper()
	r := rand.New(rand.NewPCG(1, 2))
	counts := map[uuid.UUID]int{}
	for range draws {
		id, ok := Choose(cands, r)
		if !ok {
			t.Fatal("Choose returned no candidate")
		}
		counts[id]++
	}
	return counts
}

func TestChooseWithoutCandidates(t *testing.T) {
	// Arrange
	r := rand.New(rand.NewPCG(1, 2))

	// Act
	_, ok := Choose(nil, r)

	// Assert
	if ok {
		t.Fatal("Choose(nil) reported a candidate")
	}
}

func TestChooseSpreadsEvenlyWithoutRecentPicks(t *testing.T) {
	// Arrange
	cands := candidates(10)

	// Act
	counts := countDraws(t, cands)

	// Assert
	for i, c := range cands {
		share := float64(counts[c.ID]) / draws
		if share < 0.05 || share > 0.15 {
			t.Errorf("candidate %d drawn %.1f%% of the time, want 5–15%%", i, share*100)
		}
	}
}

func TestChooseHalvesTheChanceOfRecentPicks(t *testing.T) {
	// Arrange
	cands := candidates(5, 0)

	// Act
	counts := countDraws(t, cands)

	// Assert
	others := 0
	for _, c := range cands[1:] {
		others += counts[c.ID]
	}
	ratio := float64(counts[cands[0].ID]) / (float64(others) / 4)
	if ratio < 0.4 || ratio > 0.6 {
		t.Errorf("recent place drawn %.2f times as often as the others, want about 0.5", ratio)
	}
}

func TestChooseStaysEvenWhenEveryPlaceIsRecent(t *testing.T) {
	// Arrange
	cands := candidates(4, 0, 1, 2, 3)

	// Act
	counts := countDraws(t, cands)

	// Assert
	for i, c := range cands {
		share := float64(counts[c.ID]) / draws
		if share < 0.2 || share > 0.3 {
			t.Errorf("candidate %d drawn %.1f%% of the time, want 20–30%%", i, share*100)
		}
	}
}

func TestChooseDoublesTheChanceOfLongUnpickedPlaces(t *testing.T) {
	// Arrange
	cands := candidates(10)
	cands[0].LongUnpicked = true
	cands[1].LongUnpicked = true

	// Act
	counts := countDraws(t, cands)

	// Assert
	for i, c := range cands {
		share := float64(counts[c.ID]) / draws
		low, high := 0.05, 0.11
		if c.LongUnpicked {
			low, high = 0.13, 0.21
		}
		if share < low || share > high {
			t.Errorf("candidate %d (long unpicked %v) drawn %.1f%% of the time, want %.0f–%.0f%%", i, c.LongUnpicked, share*100, low*100, high*100)
		}
	}
}

func TestChooseFollowsTheRatings(t *testing.T) {
	// Arrange
	cands := candidates(6)
	cands[0].Taste.Loved = true
	cands[1].Taste.Disliked = true

	// Act
	counts := countDraws(t, cands)

	// Assert
	others := 0
	for _, c := range cands[2:] {
		others += counts[c.ID]
	}
	unrated := float64(others) / 4
	if ratio := float64(counts[cands[0].ID]) / unrated; ratio < 1.7 || ratio > 2.3 {
		t.Errorf("a place both like is drawn %.2f times as often as an unrated one, want about 2", ratio)
	}
	if ratio := float64(counts[cands[1].ID]) / unrated; ratio < 0.4 || ratio > 0.6 {
		t.Errorf("a disliked place is drawn %.2f times as often as an unrated one, want about 0.5", ratio)
	}
}
