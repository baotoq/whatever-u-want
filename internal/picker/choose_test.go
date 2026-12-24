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

func TestChooseLowersTheChanceOfPlacesOftenTurnedDown(t *testing.T) {
	// Arrange
	cands := candidates(7)
	cands[0].DaysTurnedDown = 2
	cands[1].DaysTurnedDown = 4
	cands[2].DaysTurnedDown = 1

	// Act
	counts := countDraws(t, cands)

	// Assert
	others := 0
	for _, c := range cands[3:] {
		others += counts[c.ID]
	}
	normal := float64(others) / 4
	for i, want := range []float64{0.5, 0.25, 1} {
		if ratio := float64(counts[cands[i].ID]) / normal; ratio < want*0.8 || ratio > want*1.2 {
			t.Errorf("turned down on %d days: drawn %.2f times as often as normal, want about %.2f", cands[i].DaysTurnedDown, ratio, want)
		}
	}
}

func TestChooseNeverLeavesAPlaceOut(t *testing.T) {
	// Arrange
	c := Candidate{ID: uuid.New(), Recent: true, DaysTurnedDown: 60, Lean: -1, SameAsLast: true, SuitsMeal: -1}
	c.Taste.Disliked = true

	// Act
	id, ok := Choose([]Candidate{c}, rand.New(rand.NewPCG(1, 2)))

	// Assert
	if !ok || id != c.ID {
		t.Error("the only place was left out")
	}
}

func TestChooseLeansTowardsTheLearnedTasteOfUnratedPlaces(t *testing.T) {
	// Arrange
	cands := candidates(7)
	cands[0].Lean = 1
	cands[1].Lean = -1
	cands[2].Lean = 1
	cands[2].Taste.Rated = true

	// Act
	counts := countDraws(t, cands)

	// Assert
	others := 0
	for _, c := range cands[3:] {
		others += counts[c.ID]
	}
	normal := float64(others) / 4
	for i, want := range []float64{1.5, 0.67, 1} {
		if ratio := float64(counts[cands[i].ID]) / normal; ratio < want*0.88 || ratio > want*1.12 {
			t.Errorf("candidate %d drawn %.2f times as often as normal, want about %.2f", i, ratio, want)
		}
	}
}

func TestChooseVariesTheFoodAndFitsTheMeal(t *testing.T) {
	// Arrange
	cands := candidates(8)
	cands[0].SameAsLast = true
	cands[1].SameAsBefore = true
	cands[2].SuitsMeal = 1
	cands[3].SuitsMeal = -1

	// Act
	counts := countDraws(t, cands)

	// Assert
	others := 0
	for _, c := range cands[4:] {
		others += counts[c.ID]
	}
	normal := float64(others) / 4
	for i, want := range []float64{0.25, 0.5, 1.5, 0.67} {
		if ratio := float64(counts[cands[i].ID]) / normal; ratio < want*0.8 || ratio > want*1.2 {
			t.Errorf("candidate %d drawn %.2f times as often as normal, want about %.2f", i, ratio, want)
		}
	}
}
