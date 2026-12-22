package schema

import (
	"entgo.io/ent"
	"entgo.io/ent/dialect/entsql"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"github.com/google/uuid"
)

type TurnedDown struct {
	PlaceID uuid.UUID `json:"placeId"`
	Name    string    `json:"name"`
	By      int       `json:"by"`
}

type DailySuggestion struct {
	ent.Schema
}

func (DailySuggestion) Fields() []ent.Field {
	return []ent.Field{
		field.String("id").MaxLen(10).Immutable(),
		field.UUID("place_id", uuid.UUID{}).Optional().Nillable(),
		field.JSON("turned_down", []TurnedDown{}).Default([]TurnedDown{}),
	}
}

func (DailySuggestion) Edges() []ent.Edge {
	return []ent.Edge{
		edge.To("place", Place.Type).Field("place_id").Unique().Annotations(entsql.OnDelete(entsql.SetNull)),
	}
}
