package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/dialect/entsql"
	"entgo.io/ent/schema"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
	"github.com/google/uuid"
)

type MealPhoto struct {
	ent.Schema
}

func (MealPhoto) Fields() []ent.Field {
	return []ent.Field{
		field.UUID("id", uuid.UUID{}).Default(newID).Immutable(),
		field.UUID("pick_id", uuid.UUID{}).Optional().Nillable().Immutable(),
		field.UUID("place_id", uuid.UUID{}).Optional().Nillable().Immutable(),
		field.UUID("upload_key", uuid.UUID{}).Optional().Nillable().Immutable(),
		field.Time("cover_at").Optional().Nillable(),
		field.Int("added_by").Immutable(),
		field.Time("added_at").Default(time.Now).Immutable(),
		field.Bytes("large").Optional(),
		field.Bytes("small").Optional(),
		field.Int("bytes").Positive().Immutable(),
	}
}

func (MealPhoto) Annotations() []schema.Annotation {
	return []schema.Annotation{
		entsql.Check("num_nonnulls(pick_id, place_id) = 1"),
	}
}

func (MealPhoto) Indexes() []ent.Index {
	return []ent.Index{
		index.Fields("place_id", "upload_key").Unique(),
	}
}

func (MealPhoto) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("pick", Pick.Type).Ref("photo").Field("pick_id").Unique().Immutable(),
		edge.From("place", Place.Type).Ref("own_photos").Field("place_id").Unique().Immutable(),
		edge.From("adder", Partner.Type).Ref("added_photos").Field("added_by").Unique().Required().Immutable(),
	}
}
