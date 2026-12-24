package places

import (
	"context"
	"slices"
	"testing"

	"github.com/baotoq/whatever-u-want/ent/place"
)

func TestMissedListsLongUnpickedPlacesLongestGapFirst(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	add := func(name string, status place.Status, addedDaysAgo int, pickedDaysAgo ...int) {
		p := client.Place.Create().
			SetName(name).SetNameKey(name).
			SetStatus(status).
			SetCreatedBy(1).SetCreatedAt(t0.AddDate(0, 0, -addedDaysAgo)).
			SetUpdatedBy(1).SetUpdatedAt(t0).
			SaveX(ctx)
		for _, d := range pickedDaysAgo {
			client.Pick.Create().SetPlaceID(p.ID).SetPickedBy(2).SetPickedAt(t0.AddDate(0, 0, -d)).ExecX(ctx)
		}
	}
	add("sáu lăm", place.StatusBeenThere, 200, 120, 65)
	add("chín mươi", place.StatusBeenThere, 200, 90)
	add("trăm hai", place.StatusBeenThere, 200, 120)
	add("sáu mươi", place.StatusBeenThere, 200, 90, 60)
	add("bảy lăm chưa chốt", place.StatusBeenThere, 75)
	add("mới thêm", place.StatusBeenThere, 5)
	add("bị chê", place.StatusBlacklisted, 200, 100)
	add("muốn thử", place.StatusWantToTry, 200, 80)
	add("đã xoá", place.StatusBeenThere, 200, 70)
	client.Place.Update().Where(place.Name("đã xoá")).SetRemovedAt(t0).ExecX(ctx)

	// Act
	got, err := Missed(ctx, client, t0)

	// Assert
	if err != nil {
		t.Fatalf("Missed: %v", err)
	}
	type row struct {
		name  string
		days  int
		never bool
	}
	rows := make([]row, 0, len(got))
	for _, p := range got {
		rows = append(rows, row{p.Name, p.LongUnpicked.Days, p.LongUnpicked.NeverPicked})
	}
	want := []row{{"trăm hai", 120, false}, {"chín mươi", 90, false}, {"bảy lăm chưa chốt", 75, true}, {"sáu lăm", 65, false}}
	if !slices.Equal(rows, want) {
		t.Errorf("Missed = %v, want %v", rows, want)
	}
}
