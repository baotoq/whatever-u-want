package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
)

type Partner struct {
	ent.Schema
}

func (Partner) Fields() []ent.Field {
	return []ent.Field{
		field.Int("id").Range(1, 2).Immutable(),
		field.String("display_name").NotEmpty().MaxRuneLen(40).Unique(),
		field.String("passcode_hash").NotEmpty().Sensitive(),
		field.Time("created_at").Default(time.Now).Immutable(),
	}
}

func (Partner) Edges() []ent.Edge {
	return []ent.Edge{
		edge.To("sessions", Session.Type),
		edge.To("share_key", ShareKey.Type).Unique(),
		edge.To("created_places", Place.Type),
		edge.To("updated_places", Place.Type),
		edge.To("removed_places", Place.Type),
		edge.To("positioned_places", Place.Type),
		edge.To("blacklisted_entries", BlacklistEntry.Type),
		edge.To("restored_entries", BlacklistEntry.Type),
		edge.To("picks", Pick.Type),
		edge.To("ratings", Rating.Type),
		edge.To("turn_downs", TurnDown.Type),
		edge.To("added_photos", MealPhoto.Type),
		edge.To("added_reviewers", Reviewer.Type),
		edge.To("created_cinemas", Cinema.Type),
		edge.To("updated_cinemas", Cinema.Type),
		edge.To("cinema_seats", CinemaSeat.Type),
	}
}
