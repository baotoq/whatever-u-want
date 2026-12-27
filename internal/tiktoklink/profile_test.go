package tiktoklink

import (
	"context"
	"errors"
	"testing"
)

type fixedResolver struct {
	link string
	err  error
}

func (r fixedResolver) Resolve(context.Context, string) (string, error) { return r.link, r.err }

func TestHandleReadsWhatAPartnerPastes(t *testing.T) {
	down := errors.New("down")
	tests := []struct {
		name, text string
		resolver   fixedResolver
		want       string
		wantErr    error
		charged    bool
	}{
		{"typed", " @An.Sap_Sai ", fixedResolver{}, "an.sap_sai", nil, false},
		{"typed without @", "ansapsaigon", fixedResolver{}, "ansapsaigon", nil, false},
		{"profile link", "https://www.tiktok.com/@quan.ngon?_t=x&_r=1", fixedResolver{}, "quan.ngon", nil, false},
		{"video link", "Xem https://www.tiktok.com/@quan.ngon/video/7573678209410108680", fixedResolver{}, "quan.ngon", nil, false},
		{"short link", "https://vt.tiktok.com/ZSabc/", fixedResolver{link: "https://www.tiktok.com/@quan.ngon?_r=1"}, "quan.ngon", nil, true},
		{"short link that is down", "https://vt.tiktok.com/ZSabc/", fixedResolver{err: down}, "", ErrUnreachable, true},
		{"short link to the home page", "https://vt.tiktok.com/ZSabc/", fixedResolver{link: "https://www.tiktok.com/"}, "", ErrNotAProfile, true},
		{"post without a user", "https://www.tiktok.com/@/video/1", fixedResolver{}, "", ErrNotAProfile, false},
		{"another site", "https://www.instagram.com/quan.ngon", fixedResolver{}, "", ErrNotAProfile, false},
		{"markup", `a"><script>`, fixedResolver{}, "", ErrNotAProfile, false},
		{"display name", "Ăn Sập Sài Gòn", fixedResolver{}, "", ErrNotAProfile, false},
		{"ends with a dot", "quan.", fixedResolver{}, "", ErrNotAProfile, false},
		{"too long", "abcdefghijklmnopqrstuvwxy", fixedResolver{}, "", ErrNotAProfile, false},
		{"nothing", "  ", fixedResolver{}, "", ErrNotAProfile, false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Arrange
			charged := false

			// Act
			got, err := Handle(context.Background(), tt.resolver, tt.text, func() error { charged = true; return nil })

			// Assert
			if got != tt.want || !errors.Is(err, tt.wantErr) || charged != tt.charged {
				t.Errorf("Handle = %q, %v, charged %v; want %q, %v, %v", got, err, charged, tt.want, tt.wantErr, tt.charged)
			}
		})
	}
}
