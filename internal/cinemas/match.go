package cinemas

import (
	"context"
	"strings"

	"github.com/baotoq/whatever-u-want/ent"
	"github.com/baotoq/whatever-u-want/ent/cinema"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/google/uuid"
)

type Match struct {
	ID   uuid.UUID `json:"id"`
	Name string    `json:"name"`
}

// SavedFrom lists the cinemas saved from a link: the same link, the same place on Google Maps, or a video named in the note.
func SavedFrom(ctx context.Context, client *ent.Client, link, mapsPlaceID string) ([]Match, error) {
	matches := []Match{}
	if link == "" {
		return matches, nil
	}
	rows, err := client.Cinema.Query().Where(cinema.RemovedAtIsNil()).Order(ent.Desc(cinema.FieldCreatedAt)).All(ctx)
	if err != nil {
		return nil, err
	}
	for _, c := range rows {
		samePlace := mapsPlaceID != "" && places.MapsPlaceIDFromURL(c.MapsURL) == mapsPlaceID
		if c.MapsURL == link || samePlace || strings.Contains(c.Note, link) {
			matches = append(matches, Match{ID: c.ID, Name: c.Name})
		}
	}
	return matches, nil
}
