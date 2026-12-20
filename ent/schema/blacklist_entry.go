package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"github.com/google/uuid"
)

type BlacklistEntry struct {
	ent.Schema
}

func (BlacklistEntry) Fields() []ent.Field {
	return []ent.Field{
		field.UUID("id", uuid.UUID{}).Default(newID).Immutable(),
		field.UUID("place_id", uuid.UUID{}).Immutable(),
		field.Int("blacklisted_by").Immutable(),
		field.Time("blacklisted_at").Default(time.Now).Immutable(),
		field.String("reason").MaxRuneLen(500).Default("").Immutable(),
		field.Enum("previous_status").Values("want_to_try", "been_there").Immutable(),
		field.Int("restored_by").Optional().Nillable(),
		field.Time("restored_at").Optional().Nillable(),
	}
}

func (BlacklistEntry) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("place", Place.Type).Ref("blacklist_entries").Field("place_id").Unique().Required().Immutable(),
		edge.From("blacklister", Partner.Type).Ref("blacklisted_entries").Field("blacklisted_by").Unique().Required().Immutable(),
		edge.From("restorer", Partner.Type).Ref("restored_entries").Field("restored_by").Unique(),
	}
}
