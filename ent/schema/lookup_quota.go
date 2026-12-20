package schema

import (
	"entgo.io/ent"
	"entgo.io/ent/schema/field"
)

type LookupQuota struct {
	ent.Schema
}

func (LookupQuota) Fields() []ent.Field {
	return []ent.Field{
		field.Int("id").Range(1, 2).Immutable(),
		field.Time("window_started_at"),
		field.Int("count").NonNegative(),
	}
}
