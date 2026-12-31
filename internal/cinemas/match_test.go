package cinemas

import (
	"context"
	"testing"
	"time"
)

func TestSavedFromFindsTheCinemaBehindALink(t *testing.T) {
	const (
		short = "https://maps.app.goo.gl/abc"
		video = "https://www.tiktok.com/@a/video/7573678209410108680"
		full  = "https://www.google.com/maps/place/CGV/data=!4m6!3m5!1s0x1:0x2!8m2!3d10.7!4d106.7"
	)
	// Arrange
	client := setup(t)
	ctx := context.Background()
	create(t, client, Input{Name: "short", MapsURL: short}, t0)
	create(t, client, Input{Name: "full", MapsURL: full}, t0.Add(time.Minute))
	create(t, client, Input{Name: "video", Note: "Rạp đẹp\n" + video}, t0.Add(2*time.Minute))
	gone := create(t, client, Input{Name: "gone", MapsURL: short}, t0.Add(3*time.Minute))
	if err := Remove(ctx, client, gone.ID.String(), t0.Add(4*time.Minute)); err != nil {
		t.Fatal(err)
	}

	tests := []struct{ name, link, mapsPlaceID, want string }{
		{"the same link", short, "", "short"},
		{"another link to the same place", "https://maps.app.goo.gl/other", "0x1:0x2", "full"},
		{"a video in the note", video, "", "video"},
		{"an unknown link", "https://maps.app.goo.gl/new", "0x9:0x9", ""},
		{"no link", "", "", ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Act
			got, err := SavedFrom(ctx, client, tt.link, tt.mapsPlaceID)

			// Assert
			if err != nil || got == nil {
				t.Fatalf("got %v, %v", got, err)
			}
			if (tt.want == "" && len(got) != 0) || (tt.want != "" && (len(got) != 1 || got[0].Name != tt.want)) {
				t.Errorf("got %+v, want %q", got, tt.want)
			}
		})
	}
}
