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

type DatePlan struct {
	ent.Schema
}

func (DatePlan) Fields() []ent.Field {
	return []ent.Field{
		field.Int("id").Range(1, 1).Immutable(),
		field.String("started_on").MaxLen(10),
		field.UUID("place_id", uuid.UUID{}).Optional().Nillable(),
		field.JSON("turned_down", []TurnedDown{}).Default([]TurnedDown{}),
		field.String("day").MaxLen(10).Optional().Nillable(),
		field.Enum("meal").Values("lunch", "dinner").Default("dinner"),
		field.Int("locked_by").Optional().Nillable(),
		field.Time("locked_at").Optional().Nillable(),
	}
}

func (DatePlan) Edges() []ent.Edge {
	return []ent.Edge{
		edge.To("place", Place.Type).Field("place_id").Unique().Annotations(entsql.OnDelete(entsql.SetNull)),
		edge.To("locker", Partner.Type).Field("locked_by").Unique(),
	}
}
