package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
	"github.com/google/uuid"
)

type Rating struct {
	ent.Schema
}

func (Rating) Fields() []ent.Field {
	return []ent.Field{
		field.UUID("id", uuid.UUID{}).Default(newID).Immutable(),
		field.UUID("place_id", uuid.UUID{}).Immutable(),
		field.Int("partner_id").Immutable(),
		field.Enum("value").Values("good", "ok", "bad"),
		field.Time("rated_at").Default(time.Now),
		field.UUID("pick_id", uuid.UUID{}).Optional().Nillable(),
		field.Enum("replaced").Values("good", "ok", "bad").Optional().Nillable(),
	}
}

func (Rating) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("place", Place.Type).Ref("ratings").Field("place_id").Unique().Required().Immutable(),
		edge.From("partner", Partner.Type).Ref("ratings").Field("partner_id").Unique().Required().Immutable(),
		edge.From("pick", Pick.Type).Ref("ratings").Field("pick_id").Unique(),
	}
}

func (Rating) Indexes() []ent.Index {
	return []ent.Index{
		index.Fields("place_id", "partner_id").Unique(),
	}
}
