package places

import (
	"context"
	"errors"
	"slices"
	"testing"

	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
)

const (
	linkQ1 = "https://www.google.com/maps/place/X/@10,106,7z/data=!4m6!3m5!1s0xa1:0x1!8m2!3d10.7739!4d106.6912"
	linkQ3 = "https://www.google.com/maps/place/X/@10,106,7z/data=!4m6!3m5!1s0xa3:0x3!8m2!3d10.7800!4d106.6800"
)

func withBranches(t *testing.T, in ...BranchInput) *Place {
	t.Helper()
	return createPlace(t, setup(t), CreateInput{Name: "Vua Chả Cá", Area: ptr("Quận 1"), MapsURL: ptr(linkQ1), Branches: in})
}

func areasOf(p *Place) []string {
	areas := []string{}
	for _, b := range p.Branches {
		areas = append(areas, b.Area)
	}
	return areas
}

func TestBranchesKeepTheirOrderAndPositionAndEmptyOnesAreDropped(t *testing.T) {
	// Act
	p := withBranches(t, BranchInput{Area: " Quận  3 ", MapsURL: linkQ3}, BranchInput{}, BranchInput{Area: "Gò Vấp"})

	// Assert
	if got := areasOf(p); !slices.Equal(got, []string{"Quận 3", "Gò Vấp"}) {
		t.Fatalf("areas = %q", got)
	}
	if at := p.Branches[0].Position; at == nil || at.Lat != 10.78 || !at.Exact {
		t.Errorf("position = %+v", at)
	}
	if p.Branches[1].Position != nil {
		t.Errorf("position without a link = %+v", p.Branches[1].Position)
	}
}

func TestUpdateReplacesTheBranchesAndKeepsWhatWasReadFromAnUnchangedLink(t *testing.T) {
	// Arrange
	client := setup(t)
	short := "https://maps.app.goo.gl/abc"
	p := createPlace(t, client, CreateInput{Name: "Phở", Branches: []BranchInput{
		{Area: "Quận 3", MapsURL: linkQ3},
		{Area: "Quận 5", MapsURL: short, MapsPlaceID: ptr("0xa5:0x5"), Position: &Point{10.75, 106.66}},
	}})
	id := p.Branches[1].ID.String()
	next := []BranchInput{{ID: &id, Area: "Chợ Lớn", MapsURL: short}, {Area: "Quận 7"}}

	// Act
	got, err := Update(context.Background(), client, 2, p.ID.String(), UpdateInput{Branches: Optional[[]BranchInput]{Set: true, Value: &next}}, t0)

	// Assert
	if err != nil {
		t.Fatalf("update: %v", err)
	}
	if areas := areasOf(got); !slices.Equal(areas, []string{"Chợ Lớn", "Quận 7"}) {
		t.Fatalf("areas = %q", areas)
	}
	if b := got.Branches[0]; b.ID.String() != id || b.Position == nil || b.Position.Lat != 10.75 {
		t.Errorf("branch = %+v", b)
	}
	matches, err := MapsMatches(context.Background(), client, "0xa5:0x5", nil, t0)
	if err != nil || len(matches) != 1 {
		t.Errorf("matches = %+v, %v", matches, err)
	}
}

func TestUpdateWithoutBranchesLeavesThem(t *testing.T) {
	// Arrange
	client := setup(t)
	p := createPlace(t, client, CreateInput{Name: "Phở", Branches: []BranchInput{{Area: "Quận 3"}}})

	// Act
	got, err := Update(context.Background(), client, 1, p.ID.String(), UpdateInput{Name: Optional[string]{Set: true, Value: ptr("Phở Hoà")}}, t0)

	// Assert
	if err != nil || len(got.Branches) != 1 {
		t.Errorf("branches = %+v, %v", got, err)
	}
}

func TestBranchesAreRefusedWhenRepeatedInvalidOrTooMany(t *testing.T) {
	client := setup(t)
	tests := map[string]struct {
		in   []BranchInput
		want string
	}{
		"the first address again": {[]BranchInput{{MapsURL: linkQ1}}, "repeated"},
		"twice the same":          {[]BranchInput{{MapsURL: linkQ3}, {MapsURL: linkQ3}}, "repeated"},
		"not a link":              {[]BranchInput{{MapsURL: "quận 3"}}, "invalid"},
		"too many":                {make([]BranchInput, maxBranches+1), "too_many"},
	}
	for name, tc := range tests {
		t.Run(name, func(t *testing.T) {
			// Act
			_, err := Create(context.Background(), client, 1, CreateInput{Name: "Phở", MapsURL: ptr(linkQ1), Branches: tc.in}, t0)

			// Assert
			var fields httpx.FieldErrors
			if !errors.As(err, &fields) || fields["branches"] != tc.want {
				t.Errorf("err = %v, want %q", err, tc.want)
			}
		})
	}
}

func TestAPlaceIsFoundByTheAreaOfAnyBranch(t *testing.T) {
	// Arrange
	client := setup(t)
	ctx := context.Background()
	createPlace(t, client, CreateInput{Name: "Chả cá", Area: ptr("Quận 1"), Branches: []BranchInput{{Area: "Quận 3"}, {Area: "Quận 3"}}})
	createPlace(t, client, CreateInput{Name: "Bún", Area: ptr("Quận 5")})

	// Act
	found, err := List(ctx, client, Filter{AreaKey: "quan 3"})
	areas, areasErr := Areas(ctx, client, "quan")

	// Assert
	if err != nil || !slices.Equal(names(found), []string{"Chả cá"}) {
		t.Errorf("found = %q, %v", names(found), err)
	}
	if areasErr != nil || !slices.Equal(areas, []string{"Quận 1", "Quận 3", "Quận 5"}) {
		t.Errorf("areas = %q, %v", areas, areasErr)
	}
}
