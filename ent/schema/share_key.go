package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
)

type ShareKey struct {
	ent.Schema
}

func (ShareKey) Fields() []ent.Field {
	return []ent.Field{
		field.Int("partner_id").Unique().Immutable(),
		field.Bytes("key_hash").NotEmpty().Unique().Sensitive(),
		field.Time("created_at").Default(time.Now),
		field.Time("last_used_at").Optional().Nillable(),
	}
}

func (ShareKey) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("partner", Partner.Type).Ref("share_key").Field("partner_id").Unique().Required().Immutable(),
	}
}
