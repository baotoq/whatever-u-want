package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
	"github.com/google/uuid"
)

type Tag struct {
	ent.Schema
}

func (Tag) Fields() []ent.Field {
	return []ent.Field{
		field.UUID("id", uuid.UUID{}).Default(newID).Immutable(),
		field.Enum("kind").Values("food", "shopping").Default("food").Immutable(),
		field.String("name").NotEmpty().MaxRuneLen(30),
		field.String("name_key").NotEmpty(),
		field.Bool("taste_ignored").Default(false),
		field.Time("created_at").Default(time.Now).Immutable(),
	}
}

func (Tag) Edges() []ent.Edge {
	return []ent.Edge{
		edge.To("places", Place.Type),
	}
}

func (Tag) Indexes() []ent.Index {
	return []ent.Index{
		index.Fields("kind", "name_key").Unique(),
	}
}
