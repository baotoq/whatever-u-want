package tiktoklink

import (
	"context"
	"net/url"
	"strings"
	"time"
	"unicode"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/tag"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/redirect"
	"github.com/baotoq/whatever-u-want/internal/quota"
	"github.com/google/uuid"
)

const Budget = 4500 * time.Millisecond

const (
	ReasonNotTikTok    = "not_tiktok"
	ReasonNotAPost     = "not_a_post"
	ReasonUnreachable  = "unreachable"
	ReasonNoCaption    = "no_caption"
	ReasonNothingFound = "nothing_found"
)

type LinkResolver interface {
	Resolve(ctx context.Context, link string) (string, error)
}

type ContentReader interface {
	Read(ctx context.Context, pageURL string) (content, error)
}

type Deps struct {
	Resolver LinkResolver
	Reader   ContentReader
}

func NewDeps() Deps {
	return Deps{Resolver: redirect.New(isTikTok, isShort), Reader: NewPageReader()}
}

type Result struct {
	Link       *string            `json:"link"`
	Caption    *string            `json:"caption"`
	Name       *string            `json:"name"`
	Dishes     *string            `json:"dishes"`
	Area       *string            `json:"area"`
	AreasFound []string           `json:"areasFound"`
	Tags       []string           `json:"tags"`
	Matches    []places.LinkMatch `json:"matches"`
	Reason     *string            `json:"reason"`

	Cover           string `json:"-"`
	ProvisionalName string `json:"-"`
}

func Lookup(ctx context.Context, client *ent.Client, deps Deps, partnerID int, text string, editing *uuid.UUID, now time.Time) (Result, error) {
	res := Result{AreasFound: []string{}, Tags: []string{}, Matches: []places.LinkMatch{}}
	link, ok := extract(text)
	if !ok {
		return res.because(ReasonNotTikTok), nil
	}
	res.Link = &link

	p, isPost := parsePost(link)
	u, _ := url.Parse(link)
	if !isPost && !isShort(u) {
		return res.because(ReasonNotAPost), nil
	}
	if err := quota.Charge(ctx, client, partnerID, now); err != nil {
		return Result{}, err
	}

	network, cancel := context.WithTimeout(ctx, Budget)
	defer cancel()
	if !isPost {
		final, err := deps.Resolver.Resolve(network, link)
		if err != nil {
			return res.because(ReasonUnreachable), nil
		}
		if p, isPost = parsePost(final); !isPost {
			return res.because(ReasonNotAPost), nil
		}
	}
	canonical := p.link()
	res.Link = &canonical

	matches, err := places.TikTokMatches(ctx, client, p.ID, editing, now)
	if err != nil {
		return Result{}, err
	}
	res.Matches = matches

	page, err := deps.Reader.Read(network, p.pageURL())
	if err != nil {
		return res.because(ReasonUnreachable), nil
	}
	existing, err := client.Tag.Query().Where(tag.KindEQ(tag.KindFood)).Order(ent.Asc(tag.FieldNameKey)).Select(tag.FieldName).Strings(ctx)
	if err != nil {
		return Result{}, err
	}

	found := classify(page, existing)
	res.Cover = page.Cover
	res.ProvisionalName = provisionalName(page.Lines, found.Dishes)
	res.Tags = found.Tags
	res.Name = optional(found.Name)
	res.Dishes = optional(strings.Join(found.Dishes, ", "))
	if found.AreasFound != nil {
		res.AreasFound = found.AreasFound
	}
	if found.Area != "" {
		area, err := places.ExistingArea(ctx, client, found.Area)
		if err != nil {
			return Result{}, err
		}
		res.Area = &area
	}

	caption := strings.TrimSpace(strings.Join(page.Lines, "\n"))
	readable := strings.ContainsFunc(caption, func(r rune) bool { return unicode.IsLetter(r) || unicode.IsDigit(r) })
	if readable {
		res.Caption = &caption
	}
	if res.Name == nil && res.Dishes == nil && res.Area == nil && len(res.Tags) == 0 && len(res.AreasFound) == 0 {
		if !readable {
			return res.because(ReasonNoCaption), nil
		}
		return res.because(ReasonNothingFound), nil
	}
	return res, nil
}

func optional(s string) *string {
	if s == "" {
		return nil
	}
	return &s
}

func (r Result) because(reason string) Result {
	r.Reason = &reason
	return r
}
