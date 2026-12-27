package api

import (
	"math/rand/v2"
	"net/http"
	"net/url"
	"strconv"
	"time"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/pick"
	"github.com/baotoq/whatever-u-want/ent/place"
	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/picker"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/platform/httpx"
	"github.com/baotoq/whatever-u-want/internal/tiktoklink"
	"github.com/google/uuid"
)

const maxIDs = 500

type suggestBody struct {
	Filters struct {
		Status  []string `json:"status"`
		Tags    []string `json:"tags"`
		Area    string   `json:"area"`
		Price   []string `json:"price"`
		Regular bool     `json:"regular"`
	} `json:"filters"`
	Exclude []string  `json:"exclude"`
	Within  *[]string `json:"within"`
	Meal    pick.Meal `json:"meal"`
	Craving string    `json:"craving"`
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
	exclude := parseIDs(errs, "exclude", body.Exclude)
	var within []uuid.UUID
	if body.Within != nil {
		within = parseIDs(errs, "within", *body.Within)
	}
	if body.Meal != "" && pick.MealValidator(body.Meal) != nil {
		errs["meal"] = "invalid"
	}
	if body.Craving != "" && !tiktoklink.IsCraving(body.Craving) {
		errs["craving"] = "invalid"
	}
	if len(errs) > 0 {
		return picker.SuggestInput{}, errs
	}

	filter, err := places.ParseFilter(url.Values{
		"status":  body.Filters.Status,
		"tag":     body.Filters.Tags,
		"area":    {body.Filters.Area},
		"price":   body.Filters.Price,
		"regular": {strconv.FormatBool(body.Filters.Regular)},
	})
	if err != nil {
		return picker.SuggestInput{}, err
	}
	filter.Within = within
	return picker.SuggestInput{Filter: filter, Exclude: exclude, Meal: body.Meal, Craving: body.Craving}, nil
}

func parseIDs(errs httpx.FieldErrors, field string, raw []string) []uuid.UUID {
	if len(raw) > maxIDs {
		errs[field] = "too_many"
		return nil
	}
	ids := make([]uuid.UUID, 0, len(raw))
	for _, r := range raw {
		id, err := uuid.Parse(r)
		if err != nil {
			errs[field] = "invalid"
			return nil
		}
		ids = append(ids, id)
	}
	return ids
}

type pickBody struct {
	PlaceID string   `json:"placeId"`
	Passed  []string `json:"passed"`
}

func decodePick(w http.ResponseWriter, r *http.Request) (body pickBody, passed []uuid.UUID, ok bool) {
	if !httpx.DecodeJSON(w, r, &body) {
		return body, nil, false
	}
	errs := httpx.FieldErrors{}
	passed = parseIDs(errs, "passed", body.Passed)
	if len(errs) > 0 {
		httpx.WriteError(w, r, errs)
		return body, nil, false
	}
	return body, passed, true
}

func lockPick(w http.ResponseWriter, r *http.Request, client *ent.Client, partner auth.Partner) {
	body, passed, ok := decodePick(w, r)
	if !ok {
		return
	}
	p, err := picker.Lock(r.Context(), client, partner, body.PlaceID, time.Now(), passed...)
	respond(w, r, http.StatusCreated, p, err)
}

func todayPick(w http.ResponseWriter, r *http.Request, client *ent.Client, _ auth.Partner) {
	p, err := picker.Today(r.Context(), client, time.Now())
	respond(w, r, http.StatusOK, map[string]any{"pick": p}, err)
}
