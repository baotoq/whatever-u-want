package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"github.com/google/uuid"
)

type MealPhoto struct {
	ent.Schema
}

func (MealPhoto) Fields() []ent.Field {
	return []ent.Field{
		field.UUID("id", uuid.UUID{}).Default(newID).Immutable(),
		field.UUID("pick_id", uuid.UUID{}).Immutable(),
		field.Int("added_by").Immutable(),
		field.Time("added_at").Default(time.Now).Immutable(),
		field.Bytes("large").NotEmpty().Immutable(),
		field.Bytes("small").NotEmpty().Immutable(),
		field.Int("bytes").Positive().Immutable(),
	}
}

func (MealPhoto) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("pick", Pick.Type).Ref("photo").Field("pick_id").Unique().Required().Immutable(),
		edge.From("adder", Partner.Type).Ref("added_photos").Field("added_by").Unique().Required().Immutable(),
	}
}
