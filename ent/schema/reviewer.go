package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"github.com/google/uuid"
)

type Reviewer struct {
	ent.Schema
}

func (Reviewer) Fields() []ent.Field {
	return []ent.Field{
		field.UUID("id", uuid.UUID{}).Default(newID).Immutable(),
		field.String("handle").NotEmpty().MaxLen(24).Unique().Immutable(),
		field.String("shown_week").MaxLen(10).Default(""),
		field.Int("added_by").Immutable(),
		field.Time("added_at").Default(time.Now).Immutable(),
	}
}

func (Reviewer) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("adder", Partner.Type).Ref("added_reviewers").Field("added_by").Unique().Required().Immutable(),
	}
}
