package api

import (
	"math/rand/v2"
	"net/http"
	"net/url"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/picker"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/google/uuid"
)

const maxExclude = 500

type suggestBody struct {
	Filters struct {
		Status []string `json:"status"`
		Tags   []string `json:"tags"`
		Area   string   `json:"area"`
		Price  []string `json:"price"`
	} `json:"filters"`
	Exclude []string `json:"exclude"`
}

func suggest(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	var body suggestBody
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	in, err := parseSuggest(body)
	if err != nil {
		httpx.WriteError(w, r, err)
		return
	}
	rng := rand.New(rand.NewPCG(rand.Uint64(), rand.Uint64()))
	res, err := picker.Suggest(r.Context(), client, in, rng, time.Now())
	respond(w, r, http.StatusOK, res, err)
}

func parseSuggest(body suggestBody) (picker.SuggestInput, error) {
	errs := httpx.FieldErrors{}
	for _, s := range body.Filters.Status {
		if s == string(place.StatusBlacklisted) {
			errs["status"] = "invalid"
		}
	}
	exclude := make([]uuid.UUID, 0, len(body.Exclude))
	if len(body.Exclude) > maxExclude {
		errs["exclude"] = "too_many"
	} else {
		for _, raw := range body.Exclude {
			id, err := uuid.Parse(raw)
			if err != nil {
				errs["exclude"] = "invalid"
				break
			}
			exclude = append(exclude, id)
		}
	}
	if len(errs) > 0 {
		return picker.SuggestInput{}, errs
	}

	filter, err := places.ParseFilter(url.Values{
		"status": body.Filters.Status,
		"tag":    body.Filters.Tags,
		"area":   {body.Filters.Area},
		"price":  body.Filters.Price,
	})
	if err != nil {
		return picker.SuggestInput{}, err
	}
	return picker.SuggestInput{Filter: filter, Exclude: exclude}, nil
}

type lockBody struct {
	PlaceID string `json:"placeId"`
}

func lockPick(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	var body lockBody
	if !httpx.DecodeJSON(w, r, &body) {
		return
	}
	p, err := picker.Lock(r.Context(), client, partner, body.PlaceID, time.Now())
	respond(w, r, http.StatusCreated, p, err)
}

func todayPick(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	p, err := picker.Today(r.Context(), client, time.Now())
	respond(w, r, http.StatusOK, map[string]any{"pick": p}, err)
}
