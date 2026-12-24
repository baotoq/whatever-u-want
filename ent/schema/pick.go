package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/dialect/entsql"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
	"github.com/google/uuid"
)

type Pick struct {
	ent.Schema
}

func (Pick) Fields() []ent.Field {
	return []ent.Field{
		field.UUID("id", uuid.UUID{}).Default(newID).Immutable(),
		field.UUID("place_id", uuid.UUID{}).Immutable(),
		field.Int("picked_by").Immutable(),
		field.Time("picked_at").Default(time.Now).Immutable(),
		field.Enum("outcome").Values("pending", "marked", "kept", "skipped").Default("pending"),
		field.Enum("meal").Values("lunch", "dinner").Optional().Nillable().Immutable(),
		field.Time("agreed_at").Optional().Nillable().Immutable(),
	}
}

func (Pick) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("place", Place.Type).Ref("picks").Field("place_id").Unique().Required().Immutable(),
		edge.From("picker", Partner.Type).Ref("picks").Field("picked_by").Unique().Required().Immutable(),
		edge.To("ratings", Rating.Type).Annotations(entsql.OnDelete(entsql.SetNull)),
		edge.To("photo", MealPhoto.Type).Unique().Annotations(entsql.OnDelete(entsql.Cascade)),
	}
}

func (Pick) Indexes() []ent.Index {
	return []ent.Index{
		index.Fields("picked_at"),
		index.Fields("outcome", "picked_at"),
		index.Fields("place_id", "picked_at"),
	}
}
