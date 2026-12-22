package places

import (
	"context"
	"errors"
	"testing"

	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

const (
	operaID     = "0x31752f4649e7ca29:0x55f531b6120cae3b"
	phoneLink   = "https://maps.google.com/?q=Nha+hat&ftid=" + operaID
	browserLink = "https://www.google.com/maps/place/X/@10,106,7z/data=!4m6!3m5!1s0x1:0x2!8m2!3d10.7610!4d106.6654"
)

func TestPositionComesFromTheBestSource(t *testing.T) {
	shortLink := "https://maps.app.goo.gl/abc"
	tests := []struct {
		name  string
		in    CreateInput
		want  *Point
		exact bool
	}{
		{"link with a position", CreateInput{MapsURL: ptr(browserLink)}, &Point{10.7610, 106.6654}, true},
		{"position read from a short link", CreateInput{MapsURL: ptr(shortLink), Position: &Point{10.8, 106.7}}, &Point{10.8, 106.7}, true},
		{"place ID in the place's district", CreateInput{MapsURL: ptr(phoneLink), Area: ptr("Quận 1")}, &Point{10.7767, 106.7033}, false},
		{"place ID in another district", CreateInput{MapsURL: ptr(phoneLink), Area: ptr("Quận 7")}, nil, false},
		{"a position without a link is ignored", CreateInput{Position: &Point{10.8, 106.7}}, nil, false},
	}
	client := setup(t)
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Arrange
			tt.in.Name = tt.name

			// Act
			p, err := Create(context.Background(), client, 1, tt.in, t0)

			// Assert
			if err != nil {
				t.Fatalf("Create: %v", err)
			}
			checkPosition(t, p, tt.want, tt.exact)
		})
	}
}

func TestAPartnersPositionStaysUntilGivenUp(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	p := createPlace(t, client, CreateInput{Name: "Phở", MapsURL: ptr(browserLink)})
	here := Point{10.7, 106.6}
	set, err := SetPosition(ctx, client, 2, p.ID.String(), here, t0)
	if err != nil {
		t.Fatalf("SetPosition: %v", err)
	}
	newLink := Optional[string]{Set: true, Value: ptr(phoneLink)}
	area := Optional[string]{Set: true, Value: ptr("Quận 1")}

	// Act
	kept, err1 := Update(ctx, client, 1, p.ID.String(), UpdateInput{MapsURL: newLink, Area: area}, t0)
	back := Optional[string]{Set: true, Value: ptr(browserLink)}
	replaced, err2 := Update(ctx, client, 1, p.ID.String(), UpdateInput{MapsURL: back, DropPosition: true}, t0)

	// Assert
	if err := errors.Join(err1, err2); err != nil {
		t.Fatalf("Update: %v", err)
	}
	if set.Position.By == nil || set.Position.By.ID != 2 {
		t.Errorf("set by %+v, want partner 2", set.Position.By)
	}
	checkPosition(t, kept, &here, true)
	checkPosition(t, replaced, &Point{10.7610, 106.6654}, true)
	if replaced.Position.By != nil {
		t.Errorf("position from a link names partner %+v", replaced.Position.By)
	}
}

func TestADroppedEstimateDoesNotComeBackFromTheSameLink(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	p := createPlace(t, client, CreateInput{Name: "Phở", MapsURL: ptr(phoneLink), Area: ptr("Quận 1")})
	checkPosition(t, p, &Point{10.7767, 106.7033}, false)
	if _, err := DropPosition(ctx, client, p.ID.String(), t0); err != nil {
		t.Fatalf("DropPosition: %v", err)
	}

	// Act
	renamed, err1 := Update(ctx, client, 1, p.ID.String(), UpdateInput{Name: Optional[string]{Set: true, Value: ptr("Phở 2")}}, t0)
	searched, err2 := FillPosition(ctx, client, p.ID.String(), phoneLink, nil, operaID, t0)
	relinked, err3 := Update(ctx, client, 1, p.ID.String(), UpdateInput{MapsURL: Optional[string]{Set: true, Value: ptr(browserLink)}}, t0)

	// Assert
	if err := errors.Join(err1, err2, err3); err != nil {
		t.Fatal(err)
	}
	checkPosition(t, renamed, nil, false)
	checkPosition(t, searched, nil, false)
	checkPosition(t, relinked, &Point{10.7610, 106.6654}, true)
}

func TestRemovingTheLinkRemovesItsPosition(t *testing.T) {
	// Arrange
	client := setup(t)
	p := createPlace(t, client, CreateInput{Name: "Phở", MapsURL: ptr(browserLink)})

	// Act
	got, err := Update(context.Background(), client, 1, p.ID.String(), UpdateInput{MapsURL: Optional[string]{Set: true, Value: ptr("")}}, t0)

	// Assert
	if err != nil {
		t.Fatalf("Update: %v", err)
	}
	checkPosition(t, got, nil, false)
}

func TestSetPositionRefusesPointsOutsideVietnam(t *testing.T) {
	// Arrange
	client := setup(t)
	p := createPlace(t, client, CreateInput{Name: "Phở"})

	// Act
	_, err := SetPosition(context.Background(), client, 1, p.ID.String(), Point{48.85, 2.35}, t0)

	// Assert
	var fields httpx.FieldErrors
	if !errors.As(err, &fields) {
		t.Errorf("err = %v, want FieldErrors", err)
	}
}

func checkPosition(t *testing.T, p *Place, want *Point, exact bool) {
	t.Helper()
	got := p.Position
	if want == nil || got == nil {
		if want != nil || got != nil {
			t.Errorf("position = %+v, want %+v", got, want)
		}
		return
	}
	near := func(a, b float64) bool { return a-b < 0.0002 && b-a < 0.0002 }
	if !near(got.Lat, want.Lat) || !near(got.Lng, want.Lng) || got.Exact != exact {
		t.Errorf("position = %+v, want %+v exact %v", got, want, exact)
	}
}
