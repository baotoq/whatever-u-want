package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
	"github.com/google/uuid"
)

// CinemaSeat is where one partner sat once, and how it was.
type CinemaSeat struct {
	ent.Schema
}

func (CinemaSeat) Fields() []ent.Field {
	return []ent.Field{
		field.UUID("id", uuid.UUID{}).Default(newID).Immutable(),
		field.UUID("cinema_id", uuid.UUID{}).Immutable(),
		field.String("room").MaxRuneLen(20).Default("").Immutable(),
		field.Enum("room_size").Values("small", "large").Optional().Nillable().Immutable(),
		field.String("row").NotEmpty().MaxLen(2).Immutable(),
		field.Ints("numbers").Default([]int{}).Immutable(),
		field.Enum("distance").Values("fine", "too_close", "too_far").Immutable(),
		field.Bool("off_side").Default(false).Immutable(),
		field.String("note").MaxRuneLen(300).Default("").Immutable(),
		field.Int("created_by").Immutable(),
		field.Time("created_at").Default(time.Now).Immutable(),
		field.Time("removed_at").Optional().Nillable(),
	}
}

func (CinemaSeat) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("cinema", Cinema.Type).Ref("seats").Field("cinema_id").Unique().Required().Immutable(),
		edge.From("creator", Partner.Type).Ref("cinema_seats").Field("created_by").Unique().Required().Immutable(),
	}
}

func (CinemaSeat) Indexes() []ent.Index {
	return []ent.Index{
		index.Fields("cinema_id"),
	}
}
