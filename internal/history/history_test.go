package history

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/picker"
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
		client.Partner.Create().SetID(id).SetDisplayName(name).SetPasscodeHash("unused").ExecX(ctx)
	}
	return client
}

func addPlace(t *testing.T, client *ent.Client, name, area string) *ent.Place {
	t.Helper()
	return client.Place.Create().
		SetName(name).SetNameKey(name).
		SetArea(area).SetAreaKey(area).
		SetCreatedBy(1).SetCreatedAt(t0.AddDate(-1, 0, 0)).
		SetUpdatedBy(1).SetUpdatedAt(t0.AddDate(-1, 0, 0)).
		SaveX(context.Background())
}

func addPick(t *testing.T, client *ent.Client, placeID uuid.UUID, by int, at time.Time) uuid.UUID {
	t.Helper()
	return client.Pick.Create().SetPlaceID(placeID).SetPickedBy(by).SetPickedAt(at).SaveX(context.Background()).ID
}

func TestTimelinePagesWithoutGapsOrRepeats(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	p := addPlace(t, client, "Phở Thìn", "Quận 1")
	want := map[uuid.UUID]bool{}
	for i := range 35 {
		want[addPick(t, client, p.ID, 1+i%2, t0.Add(-time.Duration(i)*7*time.Hour))] = true
	}
	same := t0.Add(-100 * time.Hour)
	want[addPick(t, client, p.ID, 1, same)] = true
	want[addPick(t, client, p.ID, 2, same)] = true

	// Act
	first, err := Timeline(ctx, client, "", t0)
	if err != nil {
		t.Fatalf("Timeline: %v", err)
	}
	second, err := Timeline(ctx, client, *first.Next, t0)
	if err != nil {
		t.Fatalf("Timeline page 2: %v", err)
	}

	// Assert
	if len(first.Items) != PageSize || len(second.Items) != 7 || second.Next != nil {
		t.Fatalf("pages of %d and %d (next %v), want %d and 7 with no next", len(first.Items), len(second.Items), second.Next, PageSize)
	}
	seen := map[uuid.UUID]bool{}
	var prev *Entry
	for _, e := range append(first.Items, second.Items...) {
		if seen[e.ID] {
			t.Errorf("pick %s listed twice", e.ID)
		}
		seen[e.ID] = true
		if prev != nil && (e.At.After(prev.At) || (e.At.Equal(prev.At) && e.ID.String() > prev.ID.String())) {
			t.Errorf("pick %s at %s listed after %s at %s", e.ID, e.At, prev.ID, prev.At)
		}
		prev = &e
	}
	if len(seen) != len(want) {
		t.Errorf("listed %d picks, want %d", len(seen), len(want))
	}
	if first.Today != "2026-12-20" {
		t.Errorf("today = %s, want 2026-12-20", first.Today)
	}
}

func TestTimelineGroupsByVietnamDayAndKeepsChangedPlaces(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	lateEvening := addPlace(t, client, "Bún chả", "Quận 3")
	afterMidnight := addPlace(t, client, "Cháo lòng", "Quận 3")
	blacklisted := addPlace(t, client, "Lẩu dê", "")
	recentlyRemoved := addPlace(t, client, "Ốc Đào", "Quận 1")
	longRemoved := addPlace(t, client, "Bánh xèo", "Quận 1")
	client.Place.UpdateOne(blacklisted).SetStatus(place.StatusBlacklisted).ExecX(ctx)
	client.Place.UpdateOne(recentlyRemoved).SetRemovedAt(t0.AddDate(0, 0, -10)).ExecX(ctx)
	client.Place.UpdateOne(longRemoved).SetRemovedAt(t0.AddDate(0, 0, -31)).ExecX(ctx)
	addPick(t, client, lateEvening.ID, 1, time.Date(2026, 12, 18, 16, 30, 0, 0, time.UTC))
	addPick(t, client, afterMidnight.ID, 2, time.Date(2026, 12, 18, 17, 30, 0, 0, time.UTC))
	addPick(t, client, blacklisted.ID, 1, t0.Add(-time.Hour))
	addPick(t, client, recentlyRemoved.ID, 1, t0.Add(-2*time.Hour))
	addPick(t, client, longRemoved.ID, 1, t0.Add(-3*time.Hour))
	client.Place.UpdateOne(lateEvening).SetName("Bún chả Hương Liên").ExecX(ctx)

	// Act
	page, err := Timeline(ctx, client, "", t0)

	// Assert
	if err != nil {
		t.Fatalf("Timeline: %v", err)
	}
	got := map[uuid.UUID]Entry{}
	for _, e := range page.Items {
		got[e.Place.ID] = e
	}
	if len(got) != 5 {
		t.Fatalf("listed %d places, want 5", len(got))
	}
	if e := got[lateEvening.ID]; e.Day != "2026-12-18" || e.Place.Name != "Bún chả Hương Liên" {
		t.Errorf("23:30 pick: day %s name %q, want 2026-12-18 and the new name", e.Day, e.Place.Name)
	}
	if e := got[afterMidnight.ID]; e.Day != "2026-12-19" {
		t.Errorf("00:30 pick: day %s, want 2026-12-19", e.Day)
	}
	if e := got[blacklisted.ID]; e.Place.Status != "blacklisted" || e.Place.Removed {
		t.Errorf("blacklisted place: %+v", e.Place)
	}
	if e := got[recentlyRemoved.ID]; !e.Place.Removed || !e.Place.Restorable {
		t.Errorf("place removed 10 days ago: %+v, want removed and restorable", e.Place)
	}
	if e := got[longRemoved.ID]; !e.Place.Removed || e.Place.Restorable {
		t.Errorf("place removed 31 days ago: %+v, want removed and not restorable", e.Place)
	}
}

func TestTimelineRejectsAMalformedCursor(t *testing.T) {
	// Arrange
	client := setup(t)

	// Act
	_, err := Timeline(context.Background(), client, "not-a-cursor", t0)

	// Assert
	var fields httpx.FieldErrors
	if !errors.As(err, &fields) || fields["before"] != "invalid" {
		t.Errorf("err = %v, want field error on before", err)
	}
}

func TestMonthSummaryUsesVietnamMonths(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	p := addPlace(t, client, "Phở Thìn", "Quận 1")
	addPick(t, client, p.ID, 1, time.Date(2026, 10, 15, 5, 0, 0, 0, time.UTC))
	addPick(t, client, p.ID, 1, time.Date(2026, 11, 30, 16, 30, 0, 0, time.UTC))
	addPick(t, client, p.ID, 2, time.Date(2026, 11, 30, 17, 30, 0, 0, time.UTC))

	// Act
	nov, errNov := MonthSummary(ctx, client, "2026-11", t0)
	dec, errDec := MonthSummary(ctx, client, "", t0)
	_, errFuture := MonthSummary(ctx, client, "2027-01", t0)

	// Assert
	if errNov != nil || errDec != nil {
		t.Fatalf("MonthSummary: %v, %v", errNov, errDec)
	}
	if nov.Total != 1 || nov.Partners[0].Count != 1 {
		t.Errorf("November: total %d, Anh %d, want 1 and 1", nov.Total, nov.Partners[0].Count)
	}
	if dec.Month != "2026-12" || dec.Total != 1 || dec.Partners[1].Count != 1 {
		t.Errorf("December: month %s total %d, Em %d, want 2026-12, 1 and 1", dec.Month, dec.Total, dec.Partners[1].Count)
	}
	if dec.FirstMonth == nil || *dec.FirstMonth != "2026-10" || dec.CurrentMonth != "2026-12" {
		t.Errorf("bounds: first %v current %s, want 2026-10 and 2026-12", dec.FirstMonth, dec.CurrentMonth)
	}
	var fields httpx.FieldErrors
	if !errors.As(errFuture, &fields) || fields["month"] != "invalid" {
		t.Errorf("future month err = %v, want field error on month", errFuture)
	}
}

func TestDeleteFallsBackToTheEarlierPickOfTheDay(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	a := addPlace(t, client, "Phở Thìn", "Quận 1")
	b := addPlace(t, client, "Bún bò", "Quận 3")
	addPick(t, client, a.ID, 1, t0.Add(-2*time.Hour))
	later := addPick(t, client, b.ID, 2, t0.Add(-time.Hour))

	// Act
	err := Delete(ctx, client, later.String())
	again := Delete(ctx, client, later.String())

	// Assert
	if err != nil {
		t.Fatalf("Delete: %v", err)
	}
	if !errors.Is(again, httpx.ErrNotFound) {
		t.Errorf("second Delete = %v, want ErrNotFound", again)
	}
	today, err := picker.Today(ctx, client, t0)
	if err != nil {
		t.Fatalf("Today: %v", err)
	}
	if today == nil || today.Place.ID != a.ID {
		t.Errorf("today's pick = %+v, want the earlier pick of Phở Thìn", today)
	}
}

func TestTimelineNamesTheMealsPhoto(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	p := addPlace(t, client, "Phở Thìn", "Quận 1")
	without := addPick(t, client, p.ID, 1, t0.Add(-time.Hour))
	with := addPick(t, client, p.ID, 1, t0)
	photo := client.MealPhoto.Create().SetPickID(with).SetAddedBy(2).SetLarge([]byte{1}).SetSmall([]byte{1}).SetBytes(2).SaveX(ctx)

	// Act
	page, err := Timeline(ctx, client, "", t0)

	// Assert
	if err != nil {
		t.Fatalf("Timeline: %v", err)
	}
	if got := page.Items[0].Photo; got == nil || got.ID != photo.ID || got.By.DisplayName != "Em" {
		t.Errorf("photo = %+v", got)
	}
	if page.Items[1].ID != without || page.Items[1].Photo != nil {
		t.Errorf("entry without photo = %+v", page.Items[1])
	}
}
