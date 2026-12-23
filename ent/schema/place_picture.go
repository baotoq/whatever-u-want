package schema

import (
	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"github.com/google/uuid"
)

type PlacePicture struct {
	ent.Schema
}

func (PlacePicture) Fields() []ent.Field {
	return []ent.Field{
		field.UUID("id", uuid.UUID{}).Default(newID).Immutable(),
		field.UUID("place_id", uuid.UUID{}).Immutable(),
		field.Bytes("large").NotEmpty().Immutable(),
		field.Bytes("small").NotEmpty().Immutable(),
		field.Int("bytes").Positive().Immutable(),
	}
}

func (PlacePicture) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("place", Place.Type).Ref("picture").Field("place_id").Unique().Required().Immutable(),
	}
}
