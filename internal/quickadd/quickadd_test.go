package quickadd

import (
	"bytes"
	"context"
	"errors"
	"image"
	"image/jpeg"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/autofill"
	"github.com/baotoq/whatever-u-want/internal/cinemas"
	"github.com/baotoq/whatever-u-want/internal/mapslink"
	"github.com/baotoq/whatever-u-want/internal/photos"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/tiktoklink"
)

const (
	mapsURL   = "https://www.google.com/maps/place/L%E1%BA%A9u+B%C3%B2+C%C3%B4+Ba/@10,106,7z/data=!4m6!3m5!1s0x1:0x2!8m2!3d10.777928!4d106.701664"
	tiktokURL = "https://www.tiktok.com/@a/video/7573678209410108680"
)

var t0 = time.Date(2026, 12, 23, 10, 0, 0, 0, time.UTC)

func ptr[T any](v T) *T { return &v }

func setup(t *testing.T) *ent.Client {
	t.Helper()
	client := dbtest.New(t)
	client.Partner.Create().SetID(1).SetDisplayName("Anh").SetPasscodeHash("unused").ExecX(context.Background())
	return client
}

func picture(t *testing.T) []byte {
	t.Helper()
	var b bytes.Buffer
	if err := jpeg.Encode(&b, image.NewRGBA(image.Rect(0, 0, 540, 960)), nil); err != nil {
		t.Fatalf("encode: %v", err)
	}
	return b.Bytes()
}

func tiktok(r tiktoklink.Result) func(context.Context, string) (tiktoklink.Result, error) {
	return func(context.Context, string) (tiktoklink.Result, error) { return r, nil }
}

func TestAMapsLinkIsSavedWithWhatItsNameSays(t *testing.T) {
	// Arrange
	client := setup(t)
	deps := NewDeps(client, mapslink.Deps{}, tiktoklink.Deps{}, 1, t0)

	// Act
	res, err := Add(context.Background(), client, deps, 1, "Xem nè "+mapsURL, t0)
	again, againErr := Add(context.Background(), client, deps, 1, mapsURL, t0)

	// Assert
	if err := errors.Join(err, againErr); err != nil {
		t.Fatal(err)
	}
	p := res.Place
	if p == nil || p.Name != "Lẩu Bò Cô Ba" || p.Area != "Quận 1" || p.Dishes != "lẩu bò" || p.Position == nil || res.GuessedName {
		t.Fatalf("place = %+v", p)
	}
	if len(p.Tags) != 1 || p.Tags[0].Name != "lẩu" {
		t.Errorf("tags = %+v", p.Tags)
	}
	if again.Place != nil || len(again.Matches) != 1 || again.Matches[0].ID != p.ID {
		t.Errorf("second time = %+v, want the saved place", again)
	}
}

func TestATikTokLinkIsSavedWithItsCover(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	caption := strings.Repeat("Lẩu ngon ", 200)
	deps := Deps{
		TikTok: tiktok(tiktoklink.Result{
			Link: ptr(tiktokURL), Caption: &caption, Dishes: ptr("lẩu"), Area: ptr("Quận 3"), Tags: []string{"lẩu"},
			Cover: "https://p16.tiktokcdn.com/x", ProvisionalName: "Lẩu ngon",
		}),
		Cover: func(context.Context, string) ([]byte, error) { return picture(t), nil },
	}

	// Act
	res, err := Add(ctx, client, deps, 1, tiktokURL, t0)

	// Assert
	if err != nil {
		t.Fatalf("Add: %v", err)
	}
	p := res.Place
	if p.Name != "Lẩu ngon" || !res.GuessedName || p.MapsURL != "" || !strings.HasSuffix(p.Note, "\n"+tiktokURL) || len([]rune(p.Note)) > maxNote {
		t.Errorf("place = %+v, guessed %v", p, res.GuessedName)
	}
	if p.Picture == nil {
		t.Fatal("no picture")
	}
	small, err := photos.ReadCover(ctx, client, strings.TrimPrefix(*p.Picture, "/api/pictures/"), true)
	if err != nil {
		t.Fatalf("ReadCover: %v", err)
	}
	if size, err := jpeg.DecodeConfig(bytes.NewReader(small)); err != nil || size.Width != 180 || size.Height != 320 {
		t.Errorf("small picture is %dx%d, %v", size.Width, size.Height, err)
	}
}

func TestAMissingOrBrokenCoverDoesNotStopSaving(t *testing.T) {
	covers := map[string]func(context.Context, string) ([]byte, error){
		"missing": func(context.Context, string) ([]byte, error) { return nil, errors.New("gone") },
		"broken":  func(context.Context, string) ([]byte, error) { return []byte("<html>"), nil },
	}
	client := setup(t)
	for name, cover := range covers {
		t.Run(name, func(t *testing.T) {
			// Arrange
			found := tiktoklink.Result{Link: ptr(tiktokURL), Name: ptr(name), Cover: "https://p16.tiktokcdn.com/x"}

			// Act
			res, err := Add(context.Background(), client, Deps{TikTok: tiktok(found), Cover: cover}, 1, tiktokURL, t0)

			// Assert
			if err != nil || res.Place == nil || res.Place.Picture != nil {
				t.Errorf("result = %+v, %v", res, err)
			}
		})
	}
}

func TestUnusableLinksSaveNothing(t *testing.T) {
	tests := []struct {
		name, text, tiktokReason, want string
	}{
		{"no link", "quán ngon", tiktoklink.ReasonNotTikTok, ReasonNoLink},
		{"profile", "https://www.tiktok.com/@a", tiktoklink.ReasonNotAPost, ReasonNotOnePlace},
		{"unreadable video", tiktokURL, tiktoklink.ReasonUnreachable, ReasonUnreachable},
		{"Maps search", "https://www.google.com/maps/@10.7,106.6,15z", "", ReasonNotOnePlace},
	}
	client := setup(t)
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Arrange
			deps := NewDeps(client, mapslink.Deps{}, tiktoklink.Deps{}, 1, t0)
			deps.TikTok = tiktok(tiktoklink.Result{Reason: &tt.tiktokReason})

			// Act
			res, err := Add(context.Background(), client, deps, 1, tt.text, t0)

			// Assert
			if err != nil || res.Place != nil || res.Reason == nil || *res.Reason != tt.want {
				t.Errorf("result = %+v, %v; want reason %s", res, err, tt.want)
			}
		})
	}
	if n := client.Place.Query().CountX(context.Background()); n != 0 {
		t.Errorf("%d places saved, want none", n)
	}
}

func TestAMealPhotoTakesOverFromTheCover(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	p, err := places.Create(ctx, client, 1, places.CreateInput{Name: "Phở"}, t0)
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	if err := photos.StoreCover(ctx, client, p.ID, picture(t)); err != nil {
		t.Fatalf("StoreCover: %v", err)
	}
	for i := range 2 {
		meal := client.Pick.Create().SetPlaceID(p.ID).SetPickedBy(1).SetPickedAt(t0.Add(time.Duration(-i) * time.Hour)).SaveX(ctx)
		client.MealPhoto.Create().SetPickID(meal.ID).SetAddedBy(1).SetLarge([]byte{1}).SetSmall([]byte{1}).SetBytes(2).ExecX(ctx)
	}
	latest := client.Pick.Query().AllX(ctx)
	slices.SortFunc(latest, func(a, b *ent.Pick) int { return b.PickedAt.Compare(a.PickedAt) })
	want := "/api/photos/" + latest[0].QueryPhoto().OnlyX(ctx).ID.String()

	// Act
	list, err := places.List(ctx, client, places.Filter{})

	// Assert
	if err != nil || len(list) != 1 || list[0].Picture == nil || *list[0].Picture != want {
		t.Errorf("list = %+v, %v; want picture %s", list, err, want)
	}
}

func TestReadingALinkSavesNothing(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	deps := NewDeps(client, mapslink.Deps{}, tiktoklink.Deps{}, 1, t0)

	// Act
	first, err := Read(ctx, client, deps, mapsURL)

	// Assert
	if err != nil {
		t.Fatal(err)
	}
	if n := client.Place.Query().CountX(ctx); n != 0 {
		t.Fatalf("%d places saved by reading", n)
	}
	if first.Place == nil || first.Place.Name != "Lẩu Bò Cô Ba" || !slices.Equal(first.Place.Tags, []string{"lẩu"}) || len(first.Matches) != 0 {
		t.Fatalf("draft = %+v", first)
	}

	// Act
	saved, saveErr := Save(ctx, client, deps, 1, *first.Place, "", t0)
	again, againErr := Read(ctx, client, deps, mapsURL)

	// Assert
	if err := errors.Join(saveErr, againErr); err != nil {
		t.Fatal(err)
	}
	if saved.Position == nil || saved.Area != "Quận 1" || saved.Dishes != "lẩu bò" {
		t.Errorf("saved = %+v", saved)
	}
	if len(again.Matches) != 1 || again.Matches[0].ID != saved.ID || again.Place == nil {
		t.Errorf("second time = %+v, want the saved place and a draft to add anyway", again)
	}
}

func TestSavingADraftKeepsWhatThePartnerChose(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	asked := ""
	deps := Deps{Cover: func(_ context.Context, address string) ([]byte, error) {
		asked = address
		return picture(t), nil
	}}
	in := places.CreateInput{Name: "Lẩu Bò Cô Ba", Tags: []string{}, KeepTags: true}
	open := places.CreateInput{Name: "Lẩu Bò Cô Tư"}

	// Act
	p, err := Save(ctx, client, deps, 1, in, "https://p16.tiktokcdn.com/x", t0)
	other, otherErr := Save(ctx, client, deps, 1, open, "", t0)
	_, fillErr := autofill.Run(ctx, client)
	kept, keptErr := places.Get(ctx, client, p.ID.String(), t0)
	filled, filledErr := places.Get(ctx, client, other.ID.String(), t0)

	// Assert
	if err := errors.Join(err, otherErr, fillErr, keptErr, filledErr); err != nil {
		t.Fatal(err)
	}
	if asked != "https://p16.tiktokcdn.com/x" || p.Picture == nil {
		t.Errorf("cover %q, picture %v", asked, p.Picture)
	}
	if len(kept.Tags) != 0 {
		t.Errorf("tags = %+v, want none: the partner took them off", kept.Tags)
	}
	if len(filled.Tags) != 1 {
		t.Errorf("tags = %+v, want the one from the name", filled.Tags)
	}
}

func TestASaveWithoutANameIsRefused(t *testing.T) {
	// Arrange
	client := setup(t)

	// Act
	_, err := Save(context.Background(), client, Deps{}, 1, places.CreateInput{Name: "  "}, "", t0)

	// Assert
	if fields := (httpx.FieldErrors{}); !errors.As(err, &fields) || fields["name"] == "" {
		t.Errorf("err = %v, want one about the name", err)
	}
}

func TestSuggestionsAreTagsTheCoupleHasAndTheLinkDidNotGive(t *testing.T) {
	// Arrange
	existing := []string{"Cà Phê", "lẩu", "rẻ", "vỉa hè", "đồ ngọt"}

	// Act
	some := suggest(commonTags, existing, []string{"cà phê", "lẩu"})
	none := suggest(commonTags, []string{"lẩu"}, nil)

	// Assert
	if want := []string{"đồ ngọt", "vỉa hè", "rẻ"}; !slices.Equal(some, want) {
		t.Errorf("suggestions = %v, want %v", some, want)
	}
	if none == nil || len(none) != 0 {
		t.Errorf("suggestions = %v, want an empty list", none)
	}
}

func TestAPlaceToEatInAShoppingMallIsStillSaved(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	if _, err := places.Create(ctx, client, 1, places.CreateInput{Kind: "shopping", Name: "Lẩu Bò Cô Ba", MapsURL: ptr(mapsURL)}, t0); err != nil {
		t.Fatal(err)
	}

	// Act
	res, err := Add(ctx, client, NewDeps(client, mapslink.Deps{}, tiktoklink.Deps{}, 1, t0), 1, mapsURL, t0)

	// Assert
	if err != nil || res.Place == nil || res.Place.Kind != "food" {
		t.Errorf("got %+v, %v; want it saved as a place to eat at", res, err)
	}
}

func TestALinkSavedAsAShopOrACinemaIsFoundAgain(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	deps := NewDeps(client, mapslink.Deps{}, tiktoklink.Deps{}, 1, t0)
	first, err := Read(ctx, client, deps, mapsURL)
	if err != nil || first.Place == nil {
		t.Fatalf("Read: %+v, %v", first, err)
	}
	in := *first.Place
	in.Kind, in.Tags, in.Dishes = "shopping", []string{"quà"}, nil

	// Act
	shop, shopErr := Save(ctx, client, deps, 1, in, "", t0)
	cinema, cinemaErr := cinemas.Create(ctx, client, 1, cinemas.Input{Name: "CGV", MapsURL: *in.MapsURL}, t0)
	again, againErr := Read(ctx, client, deps, mapsURL)

	// Assert
	if err := errors.Join(shopErr, cinemaErr, againErr); err != nil {
		t.Fatal(err)
	}
	if shop.Kind != "shopping" || shop.Position == nil || len(shop.Tags) != 1 {
		t.Errorf("shop = %+v", shop)
	}
	if len(first.Cinemas) != 0 || len(again.Matches) != 1 || again.Matches[0].Kind != "shopping" {
		t.Errorf("matches = %+v, want the shop", again.Matches)
	}
	if len(again.Cinemas) != 1 || again.Cinemas[0].ID != cinema.ID {
		t.Errorf("cinemas = %+v, want the saved one", again.Cinemas)
	}
}

func TestShopsHaveSuggestionsOfTheirOwn(t *testing.T) {
	// Arrange
	client := setup(t)

	// Act
	d, err := Read(context.Background(), client, NewDeps(client, mapslink.Deps{}, tiktoklink.Deps{}, 1, t0), mapsURL)

	// Assert
	if err != nil || !slices.Equal(d.ShopSuggestions, commonShopTags) || slices.Contains(d.Suggestions, "quần áo") {
		t.Errorf("draft = %+v, %v", d, err)
	}
}
