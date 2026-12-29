package schema

import (
	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
	"github.com/google/uuid"
)

// Branch is a further address of a place. The first address is on the place itself.
type Branch struct {
	ent.Schema
}

func (Branch) Fields() []ent.Field {
	return []ent.Field{
		field.UUID("id", uuid.UUID{}).Default(newID).Immutable(),
		field.UUID("place_id", uuid.UUID{}).Immutable(),
		field.Int("sort").NonNegative(),
		field.String("area").MaxRuneLen(60).Default(""),
		field.String("area_key").Default(""),
		field.String("maps_url").MaxRuneLen(2000).Default(""),
		field.String("maps_place_id").MaxLen(40).Default(""),
		field.Float("lat").Optional().Nillable(),
		field.Float("lng").Optional().Nillable(),
		field.Enum("position_source").Values("link", "place_id").Optional().Nillable(),
	}
}

func (Branch) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("place", Place.Type).Ref("branches").Field("place_id").Unique().Required().Immutable(),
	}
}

func (Branch) Indexes() []ent.Index {
	return []ent.Index{
		index.Fields("place_id", "sort").Unique(),
		index.Fields("area_key"),
		index.Fields("maps_place_id"),
	}
}
