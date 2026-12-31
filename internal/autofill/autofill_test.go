package autofill

import (
	"context"
	"slices"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/dbtest"
)

var now = time.Date(2026, 12, 23, 12, 0, 0, 0, places.Vietnam)

func setup(t *testing.T) *ent.Client {
	t.Helper()
	client := dbtest.New(t)
	client.Partner.Create().SetID(1).SetDisplayName("Anh").SetPasscodeHash("unused").ExecX(context.Background())
	return client
}

func save(t *testing.T, client *ent.Client, in places.CreateInput) string {
	t.Helper()
	p, err := places.Create(context.Background(), client, 1, in, now)
	if err != nil {
		t.Fatal(err)
	}
	return p.ID.String()
}

func tidy(t *testing.T, client *ent.Client, id string) (p *places.Place, tags []string) {
	t.Helper()
	if _, err := Run(context.Background(), client); err != nil {
		t.Fatal(err)
	}
	p, err := places.Get(context.Background(), client, id, now)
	if err != nil {
		t.Fatal(err)
	}
	for _, tag := range p.Tags {
		tags = append(tags, tag.Name)
	}
	return p, tags
}

func ptr[T any](v T) *T { return &v }

func set[T any](v T) places.Optional[T] { return places.Optional[T]{Set: true, Value: &v} }

func TestRunFillsOnlyWhatIsMissing(t *testing.T) {
	const pointInDistrict1 = "https://www.google.com/maps/place/X/@10,106,7z/data=!4m6!3m5!1s0x1:0x2!8m2!3d10.777928!4d106.701664"
	const addressInDistrict10 = "https://maps.google.com/?q=C%C3%B4+Ba,+457+Ho%C3%A0+H%E1%BA%A3o,+Qu%E1%BA%ADn+10,+H%E1%BB%93+Ch%C3%AD+Minh"
	tests := []struct {
		name       string
		in         places.CreateInput
		tags       []string
		area       string
		autoFilled []string
	}{
		{"both from the text", places.CreateInput{Name: "Lẩu Cô Ba", Note: ptr("12 Lê Lợi, Quận 1")}, []string{"lẩu"}, "Quận 1", []string{"tags", "area"}},
		{"position before text", places.CreateInput{Name: "Cô Ba", MapsURL: ptr(pointInDistrict1), Note: ptr("quận 7")}, nil, "Quận 1", []string{"area"}},
		{"address before text", places.CreateInput{Name: "Cô Ba", MapsURL: ptr(addressInDistrict10), Note: ptr("quận 7")}, nil, "Quận 10", []string{"area"}},
		{"chosen by a partner", places.CreateInput{Name: "Lẩu Cô Ba", Area: ptr("Quận 3"), Tags: []string{"cay"}, Note: ptr("quận 1")}, []string{"cay"}, "Quận 3", []string{}},
		{"nothing known", places.CreateInput{Name: "Cô Ba"}, nil, "", []string{}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Arrange
			client := setup(t)
			id := save(t, client, tt.in)

			// Act
			p, tags := tidy(t, client, id)

			// Assert
			if !slices.Equal(tags, tt.tags) || p.Area != tt.area || !slices.Equal(p.AutoFilled, tt.autoFilled) {
				t.Errorf("tags %q, area %q, filled %q; want %q, %q, %q", tags, p.Area, p.AutoFilled, tt.tags, tt.area, tt.autoFilled)
			}
			if !p.UpdatedAt.Equal(now) {
				t.Errorf("updated at %s, want no change", p.UpdatedAt)
			}
		})
	}
}

func TestFieldsAPartnerChangedAreLeftAlone(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := save(t, client, places.CreateInput{Name: "Lẩu Cô Ba", Note: ptr("quận 1")})
	tidy(t, client, id)
	for _, in := range []places.UpdateInput{
		{Tags: set([]string{}), Area: set("")},
		{Note: set("quận 1, nước lẩu ngon")},
	} {
		if _, err := places.Update(ctx, client, 1, id, in, now); err != nil {
			t.Fatal(err)
		}
	}

	// Act
	p, tags := tidy(t, client, id)

	// Assert
	if len(tags) > 0 || p.Area != "" || len(p.AutoFilled) > 0 {
		t.Errorf("tags %q, area %q, filled %q; want nothing filled in again", tags, p.Area, p.AutoFilled)
	}
}

func TestAnUnrelatedEditKeepsAndCompletesWhatIsFilled(t *testing.T) {
	// Arrange
	client := setup(t)
	id := save(t, client, places.CreateInput{Name: "Lẩu Cô Ba"})
	tidy(t, client, id)
	edit := places.UpdateInput{Tags: set([]string{"lẩu"}), Area: set(""), Note: set("quận 1")}
	if _, err := places.Update(context.Background(), client, 1, id, edit, now); err != nil {
		t.Fatal(err)
	}

	// Act
	p, tags := tidy(t, client, id)

	// Assert
	if !slices.Equal(tags, []string{"lẩu"}) || p.Area != "Quận 1" || !slices.Equal(p.AutoFilled, []string{"tags", "area"}) {
		t.Errorf("tags %q, area %q, filled %q", tags, p.Area, p.AutoFilled)
	}
}

func TestAPositionSetLaterGivesTheArea(t *testing.T) {
	// Arrange
	client := setup(t)
	id := save(t, client, places.CreateInput{Name: "Cô Ba"})
	tidy(t, client, id)
	if _, err := places.SetPosition(context.Background(), client, 1, id, places.Point{Lat: 10.7950, Lng: 106.7218}, now); err != nil {
		t.Fatal(err)
	}

	// Act
	p, _ := tidy(t, client, id)

	// Assert
	if p.Area != "Bình Thạnh" {
		t.Errorf("area = %q, want Bình Thạnh", p.Area)
	}
}

func TestARequestWaitsForTheOneAlreadyFilling(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	id := save(t, client, places.CreateInput{Name: "Lẩu Cô Ba"})
	first, err := client.Tx(ctx)
	if err != nil {
		t.Fatal(err)
	}
	first.Place.Update().SetNote("đang điền").ExecX(ctx)
	time.AfterFunc(300*time.Millisecond, func() { _ = first.Commit() })

	// Act
	_, tags := tidy(t, client, id)

	// Assert
	if !slices.Equal(tags, []string{"lẩu"}) {
		t.Errorf("tags = %q, want them filled in before the request goes on", tags)
	}
}

func TestAShopGetsAnAreaButNoFoodTags(t *testing.T) {
	client := setup(t)
	id := save(t, client, places.CreateInput{Kind: "shopping", Name: "Lẩu nồi gia dụng", Note: ptr("Quận 1")})

	p, tags := tidy(t, client, id)

	if len(tags) != 0 || p.Area != "Quận 1" {
		t.Errorf("tags %v, area %q; want no tags and Quận 1", tags, p.Area)
	}
}
