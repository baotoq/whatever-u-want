package taste

import (
	"context"
	"fmt"
	"math"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/tag"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
	"github.com/google/uuid"
)

var now = time.Date(2026, 12, 23, 12, 0, 0, 0, places.Vietnam)

type world struct {
	t      *testing.T
	client *ent.Client
}

func setup(t *testing.T) world {
	t.Helper()
	client := dbtest.New(t)
	for id, name := range map[int]string{1: "Anh", 2: "Em"} {
		client.Partner.Create().SetID(id).SetDisplayName(name).SetPasscodeHash("unused").ExecX(context.Background())
	}
	w := world{t, client}
	for i := range 10 {
		w.add(fmt.Sprintf("không tag %d", i))
	}
	return w
}

func (w world) add(name string, tags ...string) uuid.UUID {
	w.t.Helper()
	p, err := places.Create(context.Background(), w.client, 1, places.CreateInput{Name: name, Tags: tags}, now.AddDate(-1, 0, 0))
	if err != nil {
		w.t.Fatal(err)
	}
	return p.ID
}

func (w world) eat(id uuid.UUID, daysAgo ...int) {
	for _, d := range daysAgo {
		w.client.Pick.Create().SetPlaceID(id).SetPickedBy(1).SetPickedAt(now.AddDate(0, 0, -d)).
			SetOutcome(pick.OutcomeKept).ExecX(context.Background())
	}
}

func (w world) turnDown(id uuid.UUID, daysAgo ...int) {
	w.t.Helper()
	for _, d := range daysAgo {
		if err := places.RecordTurnDowns(context.Background(), w.client, 1, []uuid.UUID{id}, now.AddDate(0, 0, -d)); err != nil {
			w.t.Fatal(err)
		}
	}
}

func (w world) rate(id uuid.UUID, partner int, value string) {
	w.t.Helper()
	if _, err := places.Rate(context.Background(), w.client, partner, id.String(), places.RateInput{Value: value}, now); err != nil {
		w.t.Fatal(err)
	}
}

func (w world) verdict(name string) string {
	w.t.Helper()
	learned, err := Learn(context.Background(), w.client, now)
	if err != nil {
		w.t.Fatal(err)
	}
	id := w.client.Tag.Query().Where(tag.Name(name)).OnlyIDX(context.Background())
	for _, l := range learned {
		if l.TagID == id && l.Verdict != nil {
			return *l.Verdict
		}
	}
	return ""
}

func TestVerdicts(t *testing.T) {
	tests := []struct {
		name string
		act  func(w world, ids []uuid.UUID)
		want string
	}{
		{"meals alone", func(w world, ids []uuid.UUID) {
			for _, id := range ids {
				w.eat(id, 10, 20)
			}
		}, "more"},
		{"turned down", func(w world, ids []uuid.UUID) {
			for _, id := range ids {
				w.turnDown(id, 10, 20)
			}
		}, "less"},
		{"blacklisted and bad", func(w world, ids []uuid.UUID) {
			for _, id := range ids {
				w.rate(id, 2, "bad")
				if _, err := places.Blacklist(context.Background(), w.client, 1, id.String(), places.BlacklistInput{}, now); err != nil {
					w.t.Fatal(err)
				}
			}
		}, "less"},
		{"partners disagree", func(w world, ids []uuid.UUID) {
			for _, id := range ids {
				w.rate(id, 1, "good")
				w.rate(id, 2, "bad")
			}
		}, ""},
		{"too few signs", func(w world, ids []uuid.UUID) {
			for _, id := range ids {
				w.eat(id, 10)
			}
		}, ""},
		{"one favourite place", func(w world, ids []uuid.UUID) {
			w.eat(ids[0], 10, 20, 30, 40, 50, 60, 70, 80)
		}, ""},
		{"long ago", func(w world, ids []uuid.UUID) {
			for _, id := range ids {
				w.eat(id, 181, 190, 200)
			}
		}, ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Arrange
			w := setup(t)
			ids := []uuid.UUID{w.add("a", "lẩu"), w.add("b", "lẩu"), w.add("c", "lẩu")}

			// Act
			tt.act(w, ids)

			// Assert
			if got := w.verdict("lẩu"); got != tt.want {
				t.Errorf("verdict = %q, want %q", got, tt.want)
			}
		})
	}
}

func TestATagIsJudgedAgainstTheAverage(t *testing.T) {
	// Arrange
	w := setup(t)
	untagged := w.client.Place.Query().IDsX(context.Background())
	ids := []uuid.UUID{w.add("a", "lẩu"), w.add("b", "lẩu"), w.add("c", "lẩu")}

	// Act
	for _, id := range append(untagged, ids...) {
		w.turnDown(id, 10, 20)
	}

	// Assert
	if got := w.verdict("lẩu"); got != "" {
		t.Errorf("verdict = %q, want none when everything is turned down", got)
	}
}

func TestLeansReachUntriedPlacesAndRespectTheSwitch(t *testing.T) {
	// Arrange
	w := setup(t)
	ctx := context.Background()
	for i := range 3 {
		w.eat(w.add(fmt.Sprintf("lẩu %d", i), "lẩu"), 10, 20, 30)
		w.turnDown(w.add(fmt.Sprintf("nướng %d", i), "nướng"), 10, 20, 30)
	}
	liked, disliked, mixed, plain := w.add("x", "lẩu"), w.add("y", "nướng"), w.add("z", "lẩu", "nướng"), w.add("k", "cay")

	// Act
	leans, err := Leans(ctx, w.client, now)

	// Assert
	if err != nil {
		t.Fatal(err)
	}
	if leans[liked] != 1 || leans[disliked] != -1 || math.Abs(leans[mixed]) > 0.01 || leans[plain] != 0 {
		t.Errorf("liked %.2f, disliked %.2f, mixed %.2f, plain %.2f", leans[liked], leans[disliked], leans[mixed], leans[plain])
	}

	// Act
	hotpot := w.client.Tag.Query().Where(tag.Name("lẩu")).OnlyIDX(ctx)
	err1 := Ignore(ctx, w.client, hotpot.String(), true)
	leans, err2 := Leans(ctx, w.client, now)

	// Assert
	if err1 != nil || err2 != nil || leans[liked] != 0 || leans[mixed] != -1 {
		t.Errorf("after the switch: liked %.2f, mixed %.2f (%v, %v); want 0 and -1", leans[liked], leans[mixed], err1, err2)
	}
}

func TestShopsSayNothingAboutTaste(t *testing.T) {
	// Arrange
	w := setup(t)
	p, err := places.Create(context.Background(), w.client, 1, places.CreateInput{Kind: "shopping", Name: "Bến Thành", Tags: []string{"quà"}}, now)
	if err != nil {
		t.Fatal(err)
	}

	// Act
	learned, all, err := learn(context.Background(), w.client, now)

	// Assert
	if err != nil || all[p.ID] != nil {
		t.Errorf("the shop is counted, %v", err)
	}
	for _, l := range learned {
		if l.TagID == p.Tags[0].ID {
			t.Error("the shopping tag is judged")
		}
	}
}
