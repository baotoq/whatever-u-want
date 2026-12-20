package schema

import (
	"entgo.io/ent"
	"entgo.io/ent/schema/field"
)

type SigninLock struct {
	ent.Schema
}

func (SigninLock) Fields() []ent.Field {
	return []ent.Field{
		field.Int("id").Range(1, 1).Immutable(),
		field.Int("failed_attempts").NonNegative().Default(0),
		field.Time("first_failed_at").Optional().Nillable(),
		field.Time("locked_until").Optional().Nillable(),
	}
}
