package picker

import (
	"context"
	"errors"
	"fmt"
	"math/rand/v2"
	"net/url"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

var t0 = time.Date(2026, 12, 20, 10, 0, 0, 0, time.UTC)

func setup(t *testing.T) *ent.Client {
	t.Helper()
	client := dbtest.New(t)
	ctx := context.Background()
	for id, name := range map[int]string{1: "Anh", 2: "Em"} {
		if err := client.Partner.Create().SetID(id).SetDisplayName(name).SetPasscodeHash("unused").Exec(ctx); err != nil {
			t.Fatalf("create partner %d: %v", id, err)
		}
	}
	return client
}

func addPlace(t *testing.T, client *ent.Client, name string, status place.Status) uuid.UUID {
	t.Helper()
	ctx := context.Background()
	p, err := places.Create(ctx, client, 1, places.CreateInput{Name: name}, t0)
	if err != nil {
		t.Fatalf("create %q: %v", name, err)
	}
	client.Place.UpdateOneID(p.ID).SetStatus(status).ExecX(ctx)
	return p.ID
}

func TestSuggestOnlyReturnsEligiblePlaces(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	eligible := map[uuid.UUID]bool{
		addPlace(t, client, "Phở Thìn", place.StatusWantToTry): true,
		addPlace(t, client, "Bún bò", place.StatusBeenThere):   true,
		addPlace(t, client, "Lẩu Thái", place.StatusWantToTry): true,
	}
	addPlace(t, client, "Quán chê", place.StatusBlacklisted)
	removed := addPlace(t, client, "Quán đã xoá", place.StatusWantToTry)
	client.Place.UpdateOneID(removed).SetRemovedAt(t0).SetRemovedBy(1).ExecX(ctx)
	r := rand.New(rand.NewPCG(1, 2))

	// Act
	seen := map[uuid.UUID]bool{}
	for range 200 {
		res, err := Suggest(ctx, client, SuggestInput{}, r, t0)
		if err != nil {
			t.Fatalf("Suggest: %v", err)
		}
		seen[res.Place.ID] = true
		if res.PoolSize != 3 || res.Remaining != 3 {
			t.Fatalf("poolSize %d remaining %d, want 3 and 3", res.PoolSize, res.Remaining)
		}
	}

	// Assert
	for id := range seen {
		if !eligible[id] {
			t.Errorf("suggested ineligible place %s", id)
		}
	}
	if len(seen) != len(eligible) {
		t.Errorf("suggested %d distinct places, want %d", len(seen), len(eligible))
	}
}

func TestSuggestWithNoPlaces(t *testing.T) {
	// Arrange
	client := setup(t)
	addPlace(t, client, "Quán chê", place.StatusBlacklisted)
	r := rand.New(rand.NewPCG(1, 2))

	// Act
	res, err := Suggest(context.Background(), client, SuggestInput{}, r, t0)

	// Assert
	if err != nil {
		t.Fatalf("Suggest: %v", err)
	}
	if res.Place != nil || res.PoolSize != 0 || res.Remaining != 0 {
		t.Errorf("got %+v, want no place and an empty pool", res)
	}
}

func TestSuggestSkipsExcludedPlaces(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	a := addPlace(t, client, "Phở Thìn", place.StatusWantToTry)
	b := addPlace(t, client, "Bún bò", place.StatusWantToTry)
	c := addPlace(t, client, "Lẩu Thái", place.StatusBeenThere)
	r := rand.New(rand.NewPCG(1, 2))
	in := SuggestInput{Exclude: []uuid.UUID{a, b}}

	// Act
	results := make([]SuggestResult, 0, 50)
	for range 50 {
		res, err := Suggest(ctx, client, in, r, t0)
		if err != nil {
			t.Fatalf("Suggest: %v", err)
		}
		results = append(results, res)
	}

	// Assert
	for _, res := range results {
		if res.Place == nil || res.Place.ID != c {
			t.Fatalf("got %+v, want only the place that is not excluded", res.Place)
		}
		if res.PoolSize != 3 || res.Remaining != 1 {
			t.Fatalf("poolSize %d remaining %d, want 3 and 1", res.PoolSize, res.Remaining)
		}
	}
}

func TestSuggestWhenEveryPlaceIsExcluded(t *testing.T) {
	// Arrange
	client := setup(t)
	a := addPlace(t, client, "Phở Thìn", place.StatusWantToTry)
	b := addPlace(t, client, "Bún bò", place.StatusBeenThere)
	r := rand.New(rand.NewPCG(1, 2))

	// Act
	res, err := Suggest(context.Background(), client, SuggestInput{Exclude: []uuid.UUID{a, b}}, r, t0)

	// Assert
	if err != nil {
		t.Fatalf("Suggest: %v", err)
	}
	if res.Place != nil || res.PoolSize != 2 || res.Remaining != 0 {
		t.Errorf("got %+v, want no place, poolSize 2 and remaining 0", res)
	}
}

func TestSuggestAppliesFilters(t *testing.T) {
	client := setup(t)
	ctx := context.Background()
	seed := []struct {
		in     places.CreateInput
		status place.Status
	}{
		{places.CreateInput{Name: "Phở Thìn", Area: ptr("Quận 1"), PriceBand: ptr("under_100k"), Tags: []string{"việt", "rẻ"}}, place.StatusWantToTry},
		{places.CreateInput{Name: "Lẩu Thái", Area: ptr("quan 1 "), PriceBand: ptr("from_200k_to_500k"), Tags: []string{"lẩu"}}, place.StatusBeenThere},
		{places.CreateInput{Name: "Bún bò", Area: ptr("Bình Thạnh"), PriceBand: ptr("under_100k"), Tags: []string{"việt"}}, place.StatusWantToTry},
	}
	for _, s := range seed {
		p, err := places.Create(ctx, client, 1, s.in, t0)
		if err != nil {
			t.Fatalf("create %q: %v", s.in.Name, err)
		}
		client.Place.UpdateOneID(p.ID).SetStatus(s.status).ExecX(ctx)
	}

	cases := []struct {
		name     string
		query    string
		want     []string
		poolSize int
	}{
		{"area folded", "area=QUẬN+1", []string{"Phở Thìn", "Lẩu Thái"}, 2},
		{"all tags must match", "tag=Viet&tag=re", []string{"Phở Thìn"}, 1},
		{"price band", "price=under_100k", []string{"Phở Thìn", "Bún bò"}, 2},
		{"status", "status=been_there", []string{"Lẩu Thái"}, 1},
		{"nothing matches", "tag=nhật", nil, 0},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			// Arrange
			values, _ := url.ParseQuery(tc.query)
			filter, err := places.ParseFilter(values)
			if err != nil {
				t.Fatalf("ParseFilter: %v", err)
			}
			r := rand.New(rand.NewPCG(1, 2))

			// Act
			seen := map[string]bool{}
			var poolSize int
			for range 50 {
				res, err := Suggest(ctx, client, SuggestInput{Filter: filter}, r, t0)
				if err != nil {
					t.Fatalf("Suggest: %v", err)
				}
				poolSize = res.PoolSize
				if res.Place != nil {
					seen[res.Place.Name] = true
				}
			}

			// Assert
			if poolSize != tc.poolSize {
				t.Errorf("poolSize %d, want %d", poolSize, tc.poolSize)
			}
			if len(seen) != len(tc.want) {
				t.Errorf("suggested %v, want exactly %v", seen, tc.want)
			}
			for _, name := range tc.want {
				if !seen[name] {
					t.Errorf("%q never suggested, saw %v", name, seen)
				}
			}
		})
	}
}

func ptr(s string) *string { return &s }

var (
	anh = auth.Partner{ID: 1, DisplayName: "Anh"}
	em  = auth.Partner{ID: 2, DisplayName: "Em"}
)

func TestLockRejectsBlacklistedAndRemovedPlaces(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	blacklisted := addPlace(t, client, "Quán chê", place.StatusBlacklisted)
	removed := addPlace(t, client, "Quán đã xoá", place.StatusWantToTry)
	client.Place.UpdateOneID(removed).SetRemovedAt(t0).SetRemovedBy(1).ExecX(ctx)

	// Act
	_, errBlacklisted := Lock(ctx, client, anh, blacklisted.String(), t0)
	_, errRemoved := Lock(ctx, client, anh, removed.String(), t0)

	// Assert
	var conflict httpx.ConflictError
	if !errors.As(errBlacklisted, &conflict) {
		t.Errorf("locking a blacklisted place: got %v, want a conflict", errBlacklisted)
	}
	if !errors.Is(errRemoved, httpx.ErrNotFound) {
		t.Errorf("locking a removed place: got %v, want not found", errRemoved)
	}
	if n := client.Pick.Query().CountX(ctx); n != 0 {
		t.Errorf("%d picks stored, want 0", n)
	}
}

func TestTodayFollowsTheVietnamDay(t *testing.T) {
	// 2026-12-20 00:00 in UTC+7 is 2026-12-19 17:00 UTC.
	midnight := time.Date(2026, 12, 19, 17, 0, 0, 0, time.UTC)
	cases := []struct {
		name  string
		picks []time.Duration
		want  int
	}{
		{"pick a minute before midnight is yesterday", []time.Duration{-time.Minute}, -1},
		{"pick at midnight is today", []time.Duration{-time.Minute, 0}, 1},
		{"later pick of the day wins", []time.Duration{time.Hour, 5 * time.Hour}, 1},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			// Arrange
			client := setup(t)
			ctx := context.Background()
			ids := make([]uuid.UUID, len(tc.picks))
			for i, offset := range tc.picks {
				ids[i] = addPlace(t, client, fmt.Sprintf("Quán %d", i), place.StatusWantToTry)
				if _, err := Lock(ctx, client, anh, ids[i].String(), midnight.Add(offset)); err != nil {
					t.Fatalf("Lock: %v", err)
				}
			}

			// Act
			got, err := Today(ctx, client, midnight.Add(20*time.Hour))

			// Assert
			if err != nil {
				t.Fatalf("Today: %v", err)
			}
			if tc.want < 0 {
				if got != nil {
					t.Errorf("got today's pick %s, want none", got.Place.Name)
				}
				return
			}
			if got == nil || got.Place.ID != ids[tc.want] {
				t.Errorf("got %+v, want the pick of %s", got, ids[tc.want])
			}
		})
	}
}

func TestTodayIgnoresRemovedPlaces(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := addPlace(t, client, "Phở Thìn", place.StatusWantToTry)
	if _, err := Lock(ctx, client, anh, id.String(), t0); err != nil {
		t.Fatalf("Lock: %v", err)
	}
	client.Place.UpdateOneID(id).SetRemovedAt(t0.Add(time.Minute)).SetRemovedBy(1).ExecX(ctx)

	// Act
	got, err := Today(ctx, client, t0.Add(time.Hour))

	// Assert
	if err != nil || got != nil {
		t.Errorf("got %+v, %v, want no pick", got, err)
	}
}

func TestRecentPicksAreSuggestedLessOften(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	recent := addPlace(t, client, "Phở Thìn", place.StatusWantToTry)
	other := addPlace(t, client, "Bún bò", place.StatusWantToTry)
	old := addPlace(t, client, "Lẩu Thái", place.StatusWantToTry)
	if _, err := Lock(ctx, client, anh, recent.String(), t0.Add(-27*24*time.Hour)); err != nil {
		t.Fatalf("Lock: %v", err)
	}
	if _, err := Lock(ctx, client, anh, old.String(), t0.Add(-29*24*time.Hour)); err != nil {
		t.Fatalf("Lock: %v", err)
	}
	r := rand.New(rand.NewPCG(1, 2))

	// Act
	counts := map[uuid.UUID]int{}
	for range 1000 {
		res, err := Suggest(ctx, client, SuggestInput{}, r, t0)
		if err != nil {
			t.Fatalf("Suggest: %v", err)
		}
		counts[res.Place.ID]++
	}

	// Assert
	if ratio := float64(counts[recent]) / float64(counts[other]); ratio < 0.35 || ratio > 0.65 {
		t.Errorf("place picked 27 days ago suggested %.2f times as often as a never picked one, want about 0.5", ratio)
	}
	if ratio := float64(counts[old]) / float64(counts[other]); ratio < 0.8 || ratio > 1.25 {
		t.Errorf("place picked 29 days ago suggested %.2f times as often as a never picked one, want about 1", ratio)
	}
}

func TestLongUnpickedPlacesAreSuggestedMoreOften(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	recent := addPlace(t, client, "Phở Thìn", place.StatusBeenThere)
	normal := addPlace(t, client, "Bún bò", place.StatusBeenThere)
	missed := addPlace(t, client, "Lẩu Thái", place.StatusBeenThere)
	if _, err := Lock(ctx, client, anh, recent.String(), t0.Add(-6*24*time.Hour)); err != nil {
		t.Fatalf("Lock: %v", err)
	}
	if _, err := Lock(ctx, client, em, missed.String(), t0.AddDate(0, 0, -61)); err != nil {
		t.Fatalf("Lock: %v", err)
	}
	r := rand.New(rand.NewPCG(1, 2))

	// Act
	counts := map[uuid.UUID]int{}
	labelled := false
	for range 1000 {
		res, err := Suggest(ctx, client, SuggestInput{}, r, t0)
		if err != nil {
			t.Fatalf("Suggest: %v", err)
		}
		counts[res.Place.ID]++
		if res.Place.ID == missed && res.Place.LongUnpicked != nil && res.Place.LongUnpicked.Days == 61 {
			labelled = true
		}
	}

	// Assert
	if ratio := float64(counts[recent]) / float64(counts[normal]); ratio < 0.35 || ratio > 0.65 {
		t.Errorf("place picked 6 days ago suggested %.2f times as often as a normal one, want about 0.5", ratio)
	}
	if ratio := float64(counts[missed]) / float64(counts[normal]); ratio < 1.6 || ratio > 2.5 {
		t.Errorf("place picked 61 days ago suggested %.2f times as often as a normal one, want about 2", ratio)
	}
	if !labelled {
		t.Error("suggestion of the place picked 61 days ago has no longUnpicked of 61 days")
	}
}

func TestLockShowsAsLastPickOnThePlace(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := addPlace(t, client, "Phở Thìn", place.StatusWantToTry)
	if _, err := Lock(ctx, client, anh, id.String(), t0); err != nil {
		t.Fatalf("Lock: %v", err)
	}
	em := auth.Partner{ID: 2, DisplayName: "Em"}

	// Act
	if _, err := Lock(ctx, client, em, id.String(), t0.Add(time.Hour)); err != nil {
		t.Fatalf("Lock: %v", err)
	}
	got, err := places.Get(ctx, client, id.String(), t0.Add(2*time.Hour))

	// Assert
	if err != nil {
		t.Fatalf("Get: %v", err)
	}
	if got.LastPick == nil || got.LastPick.By != em || !got.LastPick.At.Equal(t0.Add(time.Hour)) {
		t.Errorf("lastPick %+v, want Em at %s", got.LastPick, t0.Add(time.Hour))
	}
}

func TestSuggestStaysWithinTheGivenPlaces(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	near := addPlace(t, client, "Gần", place.StatusWantToTry)
	addPlace(t, client, "Xa", place.StatusWantToTry)
	rng := rand.New(rand.NewPCG(1, 2))

	// Act
	some, err1 := Suggest(ctx, client, SuggestInput{Filter: places.Filter{Within: []uuid.UUID{near}}}, rng, t0)
	none, err2 := Suggest(ctx, client, SuggestInput{Filter: places.Filter{Within: []uuid.UUID{}}}, rng, t0)

	// Assert
	if err1 != nil || err2 != nil {
		t.Fatalf("Suggest: %v, %v", err1, err2)
	}
	if some.PoolSize != 1 || some.Place == nil || some.Place.ID != near {
		t.Errorf("some = %+v", some)
	}
	if none.PoolSize != 0 || none.Place != nil {
		t.Errorf("none = %+v, want nothing for an empty list", none)
	}
}

func TestTastesNeedBothToLoveButOneToDislike(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	both := addPlace(t, client, "Cả hai mê", place.StatusWantToTry)
	one := addPlace(t, client, "Một người mê", place.StatusWantToTry)
	split := addPlace(t, client, "Cãi nhau", place.StatusWantToTry)
	for _, r := range []struct {
		partner int
		id      uuid.UUID
		value   string
	}{{1, both, "good"}, {2, both, "good"}, {1, one, "good"}, {1, split, "good"}, {2, split, "bad"}} {
		if _, err := places.Rate(ctx, client, r.partner, r.id.String(), places.RateInput{Value: r.value}, t0); err != nil {
			t.Fatalf("Rate: %v", err)
		}
	}

	// Act
	got, err := places.Tastes(ctx, client, []uuid.UUID{both, one, split})

	// Assert
	if err != nil {
		t.Fatalf("Tastes: %v", err)
	}
	if !got[both].Loved || got[one].Loved || got[one].Disliked || got[split].Loved || !got[split].Disliked {
		t.Errorf("tastes = %+v", got)
	}
}

func TestCandidatesKnowTheFoodOfTheLastMealsAndOfTheMealAhead(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	for i, name := range []string{"Lẩu Cô Ba", "Quán nướng", "Sushi Hokkaido", "Pizza 4P's"} {
		id := addPlace(t, client, name, place.StatusBlacklisted)
		client.Pick.Create().SetPlaceID(id).SetPickedBy(1).SetPickedAt(t0.AddDate(0, 0, -7*(i+1))).SetOutcome(pick.OutcomeKept).ExecX(ctx)
	}
	today := addPlace(t, client, "Phở Lệ", place.StatusBlacklisted)
	client.Pick.Create().SetPlaceID(today).SetPickedBy(1).SetPickedAt(t0).ExecX(ctx)
	type food struct {
		last, before bool
		suits        int
	}
	want := map[uuid.UUID]food{
		addPlace(t, client, "Lẩu Thái", place.StatusWantToTry):   {true, false, 1},
		addPlace(t, client, "Ramen Ichi", place.StatusWantToTry): {false, true, 0},
		addPlace(t, client, "Pizza Home", place.StatusWantToTry): {false, false, 0},
		addPlace(t, client, "Phở Thìn", place.StatusWantToTry):   {false, false, -1},
	}
	eligible, _, err := places.EligiblePlaces(ctx, client, places.Filter{}, nil)
	if err != nil {
		t.Fatalf("EligiblePlaces: %v", err)
	}

	// Act
	cands, err := readCandidates(ctx, client, eligible, pick.MealDinner, t0)

	// Assert
	if err != nil || len(cands) != len(want) {
		t.Fatalf("%d candidates, %v; want %d", len(cands), err, len(want))
	}
	for _, c := range cands {
		if got := (food{c.SameAsLast, c.SameAsBefore, c.SuitsMeal}); got != want[c.ID] {
			t.Errorf("%s = %+v, want %+v", client.Place.GetX(ctx, c.ID).Name, got, want[c.ID])
		}
	}
}

func TestCafesAreDrawnOnlyWhenAskedForOrNothingElseIsLeft(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	create := func(name string, tagNames ...string) uuid.UUID {
		p, err := places.Create(ctx, client, 1, places.CreateInput{Name: name, Tags: tagNames}, t0)
		if err != nil {
			t.Fatalf("create %q: %v", name, err)
		}
		return p.ID
	}
	hotpot := create("Lẩu Cô Ba")
	coffeeAndRice := create("Cà phê Cơm Nhà", "cà phê")
	cafe := create("Cộng", "cà phê")
	create("Chè Hiển Khánh")
	r := rand.New(rand.NewPCG(3, 4))
	draw := func(in SuggestInput) map[string]bool {
		seen := map[string]bool{}
		for range 30 {
			res, err := Suggest(ctx, client, in, r, t0)
			if err != nil || res.Place == nil {
				t.Fatalf("Suggest: %+v, %v", res, err)
			}
			seen[res.Place.Name] = true
		}
		return seen
	}

	// Act
	usual := draw(SuggestInput{})
	asked := draw(SuggestInput{Filter: places.Filter{TagKeys: []string{"ca phe"}}})
	left := draw(SuggestInput{Exclude: []uuid.UUID{hotpot, coffeeAndRice, cafe}})

	// Assert
	for name, tc := range map[string]struct {
		got  map[string]bool
		want []string
	}{
		"without a wish":      {usual, []string{"Lẩu Cô Ba", "Cà phê Cơm Nhà"}},
		"filtered by a tag":   {asked, []string{"Cộng", "Cà phê Cơm Nhà"}},
		"with nothing to eat": {left, []string{"Chè Hiển Khánh"}},
	} {
		if len(tc.got) != len(tc.want) || !tc.got[tc.want[0]] || !tc.got[tc.want[len(tc.want)-1]] {
			t.Errorf("%s: drew %v, want %q", name, tc.got, tc.want)
		}
	}
}

func TestSuggestAnswersACraving(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	pho := addPlace(t, client, "Phở Thìn", place.StatusBeenThere)
	addPlace(t, client, "Cơm tấm Ba Ghiền", place.StatusWantToTry)
	addPlace(t, client, "Bún bò chê", place.StatusBlacklisted)
	dessert := addPlace(t, client, "Chè Hiển Khánh", place.StatusWantToTry)
	r := rand.New(rand.NewPCG(1, 2))

	for name, tc := range map[string]struct {
		in    SuggestInput
		want  uuid.UUID
		pool  int
		left  int
		found bool
	}{
		"one place fits":              {SuggestInput{Craving: "soup"}, pho, 1, 1, true},
		"the only one was skipped":    {SuggestInput{Craving: "soup", Exclude: []uuid.UUID{pho}}, uuid.Nil, 1, 0, false},
		"sweets are drawn when asked": {SuggestInput{Craving: "sweet"}, dessert, 1, 1, true},
		"nothing fits":                {SuggestInput{Craving: "spicy"}, uuid.Nil, 0, 0, false},
	} {
		t.Run(name, func(t *testing.T) {
			// Act
			res, err := Suggest(ctx, client, tc.in, r, t0)

			// Assert
			if err != nil {
				t.Fatalf("Suggest: %v", err)
			}
			if res.PoolSize != tc.pool || res.Remaining != tc.left || (res.Place != nil) != tc.found {
				t.Fatalf("got %+v", res)
			}
			if tc.found && res.Place.ID != tc.want {
				t.Errorf("suggested %q", res.Place.Name)
			}
		})
	}
}
