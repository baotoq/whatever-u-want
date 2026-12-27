package reviewers

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

var sunday = time.Date(2026, 12, 27, 23, 59, 0, 0, places.Vietnam)

func setup(t *testing.T, handles ...string) *ent.Client {
	t.Helper()
	ctx := context.Background()
	client := dbtest.New(t)
	client.Partner.Create().SetID(1).SetDisplayName("Anh").SetPasscodeHash("unused").ExecX(ctx)
	for _, h := range handles {
		if err := Add(ctx, client, nil, 1, h, sunday); err != nil {
			t.Fatalf("add %s: %v", h, err)
		}
	}
	return client
}

func shown(t *testing.T, client *ent.Client, now time.Time) string {
	t.Helper()
	list, err := Read(context.Background(), client, now)
	if err != nil {
		t.Fatalf("read: %v", err)
	}
	if list.ThisWeek == nil {
		return ""
	}
	for _, r := range list.Items {
		if r.ID == *list.ThisWeek {
			return r.Handle
		}
	}
	t.Fatalf("this week's reviewer %v is not on the list", *list.ThisWeek)
	return ""
}

func TestReviewersTakeTurnsByWeek(t *testing.T) {
	// Arrange
	client := setup(t, "a1", "b1", "c1")
	monday := sunday.Add(2 * time.Minute)

	// Act
	got := []string{
		shown(t, client, sunday.AddDate(0, 0, -6)),
		shown(t, client, sunday),
		shown(t, client, monday),
		shown(t, client, monday.AddDate(0, 0, 7)),
		shown(t, client, monday.AddDate(0, 0, 14)),
	}

	// Assert
	want := []string{"a1", "a1", "b1", "c1", "a1"}
	for i := range want {
		if got[i] != want[i] {
			t.Fatalf("shown = %v, want %v", got, want)
		}
	}
}

func TestAddingKeepsThisWeeksReviewerAndRemovingMovesOn(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	empty := shown(t, client, sunday)
	for _, h := range []string{"a1", "b1"} {
		if err := Add(ctx, client, nil, 1, h, sunday); err != nil {
			t.Fatal(err)
		}
		if got := shown(t, client, sunday); got != "a1" {
			t.Fatalf("shown after adding %s = %q, want a1", h, got)
		}
	}
	list, _ := Read(ctx, client, sunday)

	// Act
	err := Remove(ctx, client, list.ThisWeek.String())

	// Assert
	if got := shown(t, client, sunday); err != nil || empty != "" || got != "b1" {
		t.Errorf("remove = %v, empty = %q, shown = %q; want b1", err, empty, got)
	}
	if err := Remove(ctx, client, list.ThisWeek.String()); !errors.Is(err, httpx.ErrNotFound) {
		t.Errorf("second remove = %v, want not found", err)
	}
}

func TestAddRefusesTheSameReviewerTwice(t *testing.T) {
	// Arrange
	client := setup(t, "quan.ngon")

	// Act
	err := Add(context.Background(), client, nil, 1, "https://www.tiktok.com/@Quan.Ngon", sunday)

	// Assert
	var fields httpx.FieldErrors
	if !errors.As(err, &fields) || fields["text"] != "exists" {
		t.Errorf("add = %v, want exists", err)
	}
}
