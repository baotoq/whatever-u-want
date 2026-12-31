package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"github.com/google/uuid"
)

// Cinema is kept apart from Place, so that nothing which suggests a meal can ever draw one.
type Cinema struct {
	ent.Schema
}

func (Cinema) Fields() []ent.Field {
	return []ent.Field{
		field.UUID("id", uuid.UUID{}).Default(newID).Immutable(),
		field.String("name").NotEmpty().MaxRuneLen(120),
		field.String("area").MaxRuneLen(60).Default(""),
		field.String("maps_url").MaxRuneLen(2000).Default(""),
		field.Strings("traits").Default([]string{}),
		field.String("note").MaxRuneLen(1000).Default(""),
		field.Int("created_by").Immutable(),
		field.Time("created_at").Default(time.Now).Immutable(),
		field.Int("updated_by"),
		field.Time("updated_at").Default(time.Now),
		field.Time("removed_at").Optional().Nillable(),
	}
}

func (Cinema) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("creator", Partner.Type).Ref("created_cinemas").Field("created_by").Unique().Required().Immutable(),
		edge.From("updater", Partner.Type).Ref("updated_cinemas").Field("updated_by").Unique().Required(),
		edge.To("seats", CinemaSeat.Type),
	}
}
