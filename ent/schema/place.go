package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/dialect/entsql"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
	"github.com/google/uuid"
)

type Place struct {
	ent.Schema
}

func (Place) Fields() []ent.Field {
	return []ent.Field{
		field.UUID("id", uuid.UUID{}).Default(newID).Immutable(),
		field.Enum("kind").Values("food", "shopping").Default("food").Immutable(),
		field.String("name").NotEmpty().MaxRuneLen(120),
		field.String("name_key"),
		field.String("dishes").MaxRuneLen(300).Default(""),
		field.String("dishes_key").Default(""),
		field.String("area").MaxRuneLen(60).Default(""),
		field.String("area_key").Default(""),
		field.Enum("price_band").
			Values("under_100k", "from_100k_to_200k", "from_200k_to_500k", "from_500k_to_1m", "from_1m_to_2m", "over_2m", "over_500k").
			Optional().Nillable(),
		field.String("maps_url").MaxRuneLen(2000).Default(""),
		field.String("maps_place_id").MaxLen(40).Default(""),
		field.Float("lat").Optional().Nillable(),
		field.Float("lng").Optional().Nillable(),
		field.Enum("position_source").Values("partner", "link", "place_id").Optional().Nillable(),
		field.Int("position_by").Optional().Nillable(),
		field.String("position_rejected").Default(""),
		field.String("note").MaxRuneLen(1000).Default(""),
		field.Enum("status").Values("want_to_try", "been_there", "blacklisted").Default("want_to_try"),
		field.Bool("regular").Default(false),
		field.Int("created_by").Immutable(),
		field.Time("created_at").Default(time.Now).Immutable(),
		field.Int("updated_by"),
		field.Time("updated_at").Default(time.Now),
		field.Enum("tags_fill").Values("open", "filled", "closed").Default("open"),
		field.Enum("area_fill").Values("open", "filled", "closed").Default("open"),
		field.Bool("fill_checked").Default(false),
		field.Time("removed_at").Optional().Nillable(),
		field.Int("removed_by").Optional().Nillable(),
	}
}

func (Place) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("creator", Partner.Type).Ref("created_places").Field("created_by").Unique().Required().Immutable(),
		edge.From("updater", Partner.Type).Ref("updated_places").Field("updated_by").Unique().Required(),
		edge.From("remover", Partner.Type).Ref("removed_places").Field("removed_by").Unique(),
		edge.From("positioner", Partner.Type).Ref("positioned_places").Field("position_by").Unique(),
		edge.From("tags", Tag.Type).Ref("places"),
		edge.To("blacklist_entries", BlacklistEntry.Type),
		edge.To("picks", Pick.Type),
		edge.To("ratings", Rating.Type),
		edge.To("turn_downs", TurnDown.Type).Annotations(entsql.OnDelete(entsql.Cascade)),
		edge.To("branches", Branch.Type).Annotations(entsql.OnDelete(entsql.Cascade)),
		edge.To("own_photo", MealPhoto.Type).Unique().Annotations(entsql.OnDelete(entsql.Cascade)),
		edge.To("picture", PlacePicture.Type).Unique().Annotations(entsql.OnDelete(entsql.Cascade)),
	}
}

func (Place) Indexes() []ent.Index {
	return []ent.Index{
		index.Fields("name_key"),
		index.Fields("area_key"),
		index.Fields("maps_place_id"),
	}
}
