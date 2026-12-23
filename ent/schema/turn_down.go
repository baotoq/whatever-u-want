package schema

import (
	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
	"github.com/google/uuid"
)

type TurnDown struct {
	ent.Schema
}

func (TurnDown) Fields() []ent.Field {
	return []ent.Field{
		field.UUID("id", uuid.UUID{}).Default(newID).Immutable(),
		field.UUID("place_id", uuid.UUID{}).Immutable(),
		field.Int("partner_id").Immutable(),
		field.String("day").MaxLen(10).Immutable(),
		field.Time("turned_down_at").Immutable(),
	}
}

func (TurnDown) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("place", Place.Type).Ref("turn_downs").Field("place_id").Unique().Required().Immutable(),
		edge.From("partner", Partner.Type).Ref("turn_downs").Field("partner_id").Unique().Required().Immutable(),
	}
}

func (TurnDown) Indexes() []ent.Index {
	return []ent.Index{
		index.Fields("place_id", "day").Unique(),
	}
}
