package today

import (
	"context"
	"errors"
	"slices"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/branch"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/ent/rating"
	"github.com/baotoq/whatever-u-want/ent/schema"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/textkey"
	"github.com/google/uuid"
)

const metre = 1.0 / 111_195

func addPlaceNear(client *ent.Client, name string, metresAway float64, area string) uuid.UUID {
	id := addPlace(client, name, place.StatusWantToTry)
	client.Place.UpdateOneID(id).SetArea(area).SetAreaKey(textkey.Fold(area)).
		SetLat(10.77 + metresAway*metre).SetLng(106.69).SetPositionSource(place.PositionSourceLink).
		ExecX(context.Background())
	return id
}

func addPlaceIn(client *ent.Client, name, area string) uuid.UUID {
	id := addPlace(client, name, place.StatusWantToTry)
	client.Place.UpdateOneID(id).SetArea(area).SetAreaKey(textkey.Fold(area)).ExecX(context.Background())
	return id
}

func rate(client *ent.Client, id uuid.UUID, values ...rating.Value) {
	for i, v := range values {
		client.Rating.Create().SetPlaceID(id).SetPartnerID(i + 1).SetValue(v).ExecX(context.Background())
	}
}

func namesOf(backups []CloseBy) []string {
	names := []string{}
	for _, b := range backups {
		names = append(names, b.Name)
	}
	return names
}

func TestBackupsAreTheClosestPlacesTheyWouldGoTo(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	opened(t, client, noon)
	addPick(client, addPlaceNear(client, "bữa sớm", 10, "Quận 1"), noon.Add(-time.Hour))
	addPick(client, addPlaceNear(client, "đóng cửa", 0, "Quận 1"), noon)
	addPlaceNear(client, "1 km", 1000, "Quận 1")
	estimated := addPlaceNear(client, "300 m", 300, "Quận 1")
	client.Place.UpdateOneID(estimated).SetPositionSource(place.PositionSourcePlaceID).ExecX(ctx)
	addPlaceNear(client, "3,1 km", 3100, "Quận 1")
	rate(client, addPlaceNear(client, "dở", 20, "Quận 1"), rating.ValueGood, rating.ValueBad)
	client.Place.UpdateOneID(addPlaceNear(client, "chê", 30, "Quận 1")).SetStatus(place.StatusBlacklisted).ExecX(ctx)
	client.Place.UpdateOneID(addPlaceNear(client, "xoá", 40, "Quận 1")).SetRemovedAt(noon).SetRemovedBy(1).ExecX(ctx)
	turnedDown := addPlaceNear(client, "đổi rồi", 50, "Quận 1")
	saturday := addPlaceNear(client, "thứ Bảy", 60, "Quận 1")
	client.DatePlan.UpdateOneID(planID).
		SetTurnedDown([]schema.TurnedDown{{PlaceID: turnedDown, Name: "đổi rồi", By: 1}}).
		SetPlaceID(saturday).SetDay("2026-12-26").SetLockedBy(2).SetLockedAt(noon).
		ExecX(ctx)

	// Act
	got := opened(t, client, noon.Add(time.Minute)).Backups

	// Assert
	if names := namesOf(got); !slices.Equal(names, []string{"300 m", "1 km"}) {
		t.Fatalf("backups = %q", names)
	}
	if *got[0].Metres != 300 || got[0].Exact || *got[1].Metres != 1000 || !got[1].Exact {
		t.Errorf("distances = %d (exact %v), %d (exact %v)", *got[0].Metres, got[0].Exact, *got[1].Metres, got[1].Exact)
	}
}

func TestPlacesInTheSameAreaFillTheFreeLines(t *testing.T) {
	tests := []struct {
		name string
		meal func(*ent.Client) uuid.UUID
		want []string
	}{
		{"the meal's place has a position", func(c *ent.Client) uuid.UUID { return addPlaceNear(c, "bữa", 0, "Quận 1") }, []string{"200 m", "mê"}},
		{"the meal's place has only an area", func(c *ent.Client) uuid.UUID { return addPlaceIn(c, "bữa", "Quận 1") }, []string{"mê", "mới"}},
		{"the meal's place has neither", func(c *ent.Client) uuid.UUID { return addPlace(c, "bữa", place.StatusWantToTry) }, []string{}},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			// Arrange
			client := setup(t)
			rate(client, addPlaceIn(client, "mê", "quan 1"), rating.ValueGood, rating.ValueGood)
			addPlaceIn(client, "cũ", "Quận 1")
			addPlaceNear(client, "200 m", 200, "Quận 1")
			addPlaceIn(client, "nơi khác", "Quận 3")
			addPlace(client, "không rõ", place.StatusWantToTry)
			addPlaceIn(client, "mới", "Quận 1")
			addPick(client, tc.meal(client), noon)

			// Act
			got := opened(t, client, noon.Add(time.Minute)).Backups

			// Assert
			if names := namesOf(got); !slices.Equal(names, tc.want) {
				t.Errorf("backups = %q, want %q", names, tc.want)
			}
		})
	}
}

func TestSwitchingToABackupLeavesTheClosedPlaceUntouched(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	evening := at(23, 18)
	closed := addPlaceNear(client, "đóng cửa", 0, "Quận 1")
	lockedFor(t, client, em, "2026-12-23")
	backup := addPlaceNear(client, "dự phòng", 300, "Quận 1")
	if err := Settle(ctx, client, evening); err != nil {
		t.Fatal(err)
	}
	before := opened(t, client, evening)

	// Act
	switched := must(t)(Switch(ctx, client, anh, before.Pick.ID.String(), backup.String(), evening))
	late := must(t)(Switch(ctx, client, em, before.Pick.ID.String(), closed.String(), evening.Add(time.Second)))
	if err := Settle(ctx, client, evening.AddDate(0, 0, 1)); err != nil {
		t.Fatal(err)
	}
	after := opened(t, client, evening.AddDate(0, 0, 1))
	meals, err1 := places.LastMeals(ctx, client, []uuid.UUID{closed, backup})
	left, err2 := places.Get(ctx, client, closed.String(), evening.AddDate(0, 0, 1))

	// Assert
	if err := errors.Join(err1, err2); err != nil {
		t.Fatal(err)
	}
	if switched.Pick.Place.ID != backup || switched.Pick.By != anh || switched.Pick.Meal == nil || *switched.Pick.Meal != pick.MealDinner {
		t.Errorf("after the switch = %+v", switched.Pick)
	}
	if len(before.Backups) != 1 || len(switched.Backups) != 0 {
		t.Errorf("backups = %q, then %q; want the closed place not to be one", namesOf(before.Backups), namesOf(switched.Backups))
	}
	if late.Pick.ID != switched.Pick.ID {
		t.Errorf("a tap on the old card made %q the meal", late.Pick.Place.Name)
	}
	if after.LastMeal == nil || after.LastMeal.PlaceID != backup || statusOf(client, backup) != place.StatusBeenThere {
		t.Errorf("the day after: last meal %+v, backup is %s", after.LastMeal, statusOf(client, backup))
	}
	if _, eaten := meals[closed]; eaten || left.LastPick != nil || left.Status != string(place.StatusWantToTry) {
		t.Errorf("the closed place counts as eaten: %v, last lock-in %+v, %s", eaten, left.LastPick, left.Status)
	}
}

func TestAfterAMealACafeIsNamedAndNeverOneAsItsBackup(t *testing.T) {
	const area = "Quận 1"
	tests := []struct {
		name, meal string
		backups    []string
		stop       string
	}{
		{"a restaurant", "Lẩu Cô Ba", []string{"Phở Thìn"}, "Cộng Cà Phê"},
		{"a café", "Cà Phê Vợt", []string{"Cộng Cà Phê", "Kem Bạch Đằng"}, ""},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			// Arrange
			client := setup(t)
			addPlaceNear(client, "Phở Thìn", 100, area)
			addPlaceNear(client, "Cộng Cà Phê", 400, area)
			addPlaceNear(client, "Kem Bạch Đằng", 2000, area)
			rate(client, addPlaceNear(client, "Trà Sữa Dở", 50, area), rating.ValueGood, rating.ValueBad)
			addPick(client, addPlaceNear(client, tc.meal, 0, area), noon)

			// Act
			got := opened(t, client, noon.Add(time.Minute))

			// Assert
			stop := ""
			if got.Stop != nil {
				stop = got.Stop.Name
			}
			if backups := namesOf(got.Backups); !slices.Equal(backups, tc.backups) || stop != tc.stop {
				t.Errorf("backups %q and stop %q, want %q and %q", backups, stop, tc.backups, tc.stop)
			}
		})
	}
}

func TestCafesWithinAWalkTakeTurnsByWeek(t *testing.T) {
	away := func(name string, metres int) CloseBy { return CloseBy{Name: name, Metres: &metres} }
	inArea := func(name string) CloseBy { return CloseBy{Name: name} }
	tests := []struct {
		name string
		all  around
		want []string
	}{
		{"within a walk", around{near: []CloseBy{away("2 km", 2000), away("900 m", 900), away("200 m", 200)}, others: []CloseBy{inArea("cùng khu")}},
			[]string{"200 m", "900 m"}},
		{"none within a walk", around{near: []CloseBy{away("2 km", 2000), away("1,5 km", 1500)}, others: []CloseBy{inArea("cùng khu")}},
			[]string{"1,5 km"}},
		{"only the area is known", around{loved: []CloseBy{inArea("mê")}, others: []CloseBy{inArea("a"), inArea("b")}},
			[]string{"a", "b", "mê"}},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			// Act
			var named []string
			for week := range len(tc.want) {
				monday := at(21, 0).AddDate(0, 0, 7*week)
				first, last := tc.all.inTurn(monday), tc.all.inTurn(monday.AddDate(0, 0, 7).Add(-time.Minute))
				if first.Name != last.Name {
					t.Errorf("week %d starts with %q and ends with %q", week, first.Name, last.Name)
				}
				named = append(named, first.Name)
			}

			// Assert
			slices.Sort(named)
			if !slices.Equal(named, tc.want) {
				t.Errorf("named %q, want each of %q once", named, tc.want)
			}
		})
	}
}

func TestTheClosestBranchCountsAsTheBackup(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	addPick(client, addPlaceNear(client, "bữa", 0, "Quận 1"), noon)
	chain := addPlaceNear(client, "chuỗi", 9000, "Gò Vấp")
	client.Branch.Create().SetPlaceID(chain).SetSort(0).SetArea("Quận 3").SetAreaKey("quan 3").SetMapsURL("https://maps.example/q3").
		SetLat(10.77 + 400*metre).SetLng(106.69).SetPositionSource(branch.PositionSourceLink).
		ExecX(ctx)

	// Act
	got := opened(t, client, noon.Add(time.Minute)).Backups

	// Assert
	if len(got) != 1 || *got[0].Metres != 400 || got[0].Area != "Quận 3" || got[0].MapsURL != "https://maps.example/q3" {
		t.Errorf("backups = %+v", got)
	}
}

func TestAShopIsNoBackup(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	opened(t, client, noon)
	addPick(client, addPlaceNear(client, "đóng cửa", 0, "Quận 1"), noon)
	addPlaceNear(client, "quán ăn", 300, "Quận 1")
	shop, err := places.Create(ctx, client, 1, places.CreateInput{Kind: "shopping", Name: "cà phê vải"}, noon)
	if err != nil {
		t.Fatal(err)
	}
	client.Place.UpdateOneID(shop.ID).SetArea("Quận 1").SetAreaKey(textkey.Fold("Quận 1")).
		SetLat(10.77).SetLng(106.69).SetPositionSource(place.PositionSourceLink).ExecX(ctx)

	// Act
	state, err := Read(ctx, client, noon)

	// Assert
	if err != nil || !slices.Equal(namesOf(state.Backups), []string{"quán ăn"}) || state.Stop != nil {
		t.Errorf("backups %v, stop %v, %v; want only the place to eat at", namesOf(state.Backups), state.Stop, err)
	}
}
