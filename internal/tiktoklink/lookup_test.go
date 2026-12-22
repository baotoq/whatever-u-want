package tiktoklink

import (
	"context"
	"errors"
	"slices"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
	"github.com/baotoq/whatever-u-want/internal/quota"
	"github.com/google/uuid"
)

const (
	postID   = "7573678209410108680"
	postLink = "https://www.tiktok.com/@a/video/" + postID
	short    = "https://vt.tiktok.com/ZSabc/"
)

var t0 = time.Date(2026, 12, 22, 10, 0, 0, 0, time.UTC)

type fakeResolver string

func (f fakeResolver) Resolve(context.Context, string) (string, error) { return string(f), nil }

type fakeReader struct {
	content content
	err     error
}

func (f fakeReader) Read(context.Context, string) (content, error) { return f.content, f.err }

func setup(t *testing.T) *ent.Client {
	t.Helper()
	client := dbtest.New(t)
	for id, name := range map[int]string{1: "Anh", 2: "Em"} {
		if err := client.Partner.Create().SetID(id).SetDisplayName(name).SetPasscodeHash("unused").Exec(context.Background()); err != nil {
			t.Fatalf("create partner %d: %v", id, err)
		}
	}
	return client
}

func ptr[T any](v T) *T { return &v }

func value(s *string) string {
	if s == nil {
		return "<nil>"
	}
	return *s
}

func TestLookupFillsFromAShortLink(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	if _, err := places.Create(ctx, client, 1, places.CreateInput{Name: "Cơm tấm", Area: ptr("quan 1")}, t0); err != nil {
		t.Fatalf("create: %v", err)
	}
	deps := Deps{
		Resolver: fakeResolver(postLink + "?_r=1"),
		Reader:   fakeReader{content: content{Lines: []string{"Lẩu bò cay", "📍 Lẩu Cô Ba - 12 Lê Lợi, Q1"}}},
	}

	// Act
	res, err := Lookup(ctx, client, deps, 1, "Xem nè "+short, nil, t0)

	// Assert
	if err != nil {
		t.Fatalf("Lookup: %v", err)
	}
	if value(res.Link) != postLink || value(res.Name) != "Lẩu Cô Ba" || value(res.Dishes) != "lẩu bò" || value(res.Area) != "quan 1" {
		t.Errorf("link %s name %s dishes %s area %s", value(res.Link), value(res.Name), value(res.Dishes), value(res.Area))
	}
	if !slices.Equal(res.Tags, []string{"cay", "lẩu"}) || res.Reason != nil {
		t.Errorf("tags %q reason %s", res.Tags, value(res.Reason))
	}
}

func TestLookupExplainsWhyNothingWasFilled(t *testing.T) {
	tests := []struct {
		name, text string
		deps       Deps
		want       string
	}{
		{"no link", "Lẩu ngon", Deps{}, ReasonNotTikTok},
		{"profile", "https://www.tiktok.com/@a", Deps{}, ReasonNotAPost},
		{"short link to the home page", short, Deps{Resolver: fakeResolver("https://www.tiktok.com/?_r=1")}, ReasonNotAPost},
		{"unreadable page", postLink, Deps{Reader: fakeReader{err: errUnreadable}}, ReasonUnreachable},
		{"only emoji", postLink, Deps{Reader: fakeReader{content: content{Lines: []string{"🔥🔥"}}}}, ReasonNoCaption},
		{"nothing known", postLink, Deps{Reader: fakeReader{content: content{Lines: []string{"Trời đẹp quá"}}}}, ReasonNothingFound},
	}
	client := setup(t)
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Act
			res, err := Lookup(context.Background(), client, tt.deps, 1, tt.text, nil, t0)

			// Assert
			if err != nil || value(res.Reason) != tt.want {
				t.Errorf("reason = %s, %v; want %s", value(res.Reason), err, tt.want)
			}
		})
	}
}

func TestLookupSharesTheQuotaWithMaps(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	for range quota.PerWindow {
		if err := quota.Charge(ctx, client, 1, t0); err != nil {
			t.Fatalf("charge: %v", err)
		}
	}

	// Act
	_, err := Lookup(ctx, client, Deps{Reader: fakeReader{}}, 1, postLink, nil, t0.Add(time.Minute))

	// Assert
	var exceeded quota.ExceededError
	if !errors.As(err, &exceeded) {
		t.Errorf("err = %v, want ExceededError", err)
	}
}

func TestLookupReportsPlacesWithTheSamePostEvenWhenThePageFails(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	add := func(name string, in places.CreateInput) uuid.UUID {
		in.Name = name
		p, err := places.Create(ctx, client, 1, in, t0)
		if err != nil {
			t.Fatalf("create %s: %v", name, err)
		}
		return p.ID
	}
	inLink := add("Ô link", places.CreateInput{MapsURL: ptr(postLink)})
	inNote := add("Chê", places.CreateInput{Note: ptr("ngon\n" + postLink + "\nđi thử")})
	if _, err := places.Blacklist(ctx, client, 2, inNote.String(), places.BlacklistInput{Reason: ptr("đông quá")}, t0); err != nil {
		t.Fatalf("blacklist: %v", err)
	}
	recent := add("Vừa xoá", places.CreateInput{MapsURL: ptr("https://www.tiktok.com/@b/photo/" + postID)})
	client.Place.UpdateOneID(recent).SetRemovedAt(t0.Add(-29 * 24 * time.Hour)).SetRemovedBy(1).ExecX(ctx)
	old := add("Xoá lâu rồi", places.CreateInput{MapsURL: ptr(postLink)})
	client.Place.UpdateOneID(old).SetRemovedAt(t0.Add(-31 * 24 * time.Hour)).SetRemovedBy(1).ExecX(ctx)
	add("ID dài hơn", places.CreateInput{MapsURL: ptr(postLink + "9")})
	editing := add("Đang sửa", places.CreateInput{MapsURL: ptr(postLink)})

	// Act
	res, err := Lookup(ctx, client, Deps{Reader: fakeReader{err: errUnreadable}}, 1, postLink, &editing, t0)

	// Assert
	if err != nil {
		t.Fatalf("Lookup: %v", err)
	}
	got := map[uuid.UUID]places.LinkMatch{}
	for _, m := range res.Matches {
		got[m.ID] = m
	}
	if len(got) != 3 || got[inLink].Name == "" || got[recent].RemovedAt == nil {
		t.Errorf("matches = %+v, want the link, the note and the recently removed place", res.Matches)
	}
	if b := got[inNote].Blacklist; b == nil || b.By.DisplayName != "Em" || b.Reason != "đông quá" {
		t.Errorf("blacklisted match = %+v", got[inNote])
	}
}
