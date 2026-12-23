-- modify "places" table
ALTER TABLE "places" ADD COLUMN "tags_fill" character varying NOT NULL DEFAULT 'open', ADD COLUMN "area_fill" character varying NOT NULL DEFAULT 'open', ADD COLUMN "fill_checked" boolean NOT NULL DEFAULT false;
-- create "turn_downs" table
CREATE TABLE "turn_downs" ("id" uuid NOT NULL, "day" character varying NOT NULL, "turned_down_at" timestamptz NOT NULL, "partner_id" bigint NOT NULL, "place_id" uuid NOT NULL, PRIMARY KEY ("id"), CONSTRAINT "turn_downs_partners_turn_downs" FOREIGN KEY ("partner_id") REFERENCES "partners" ("id") ON UPDATE NO ACTION ON DELETE NO ACTION, CONSTRAINT "turn_downs_places_turn_downs" FOREIGN KEY ("place_id") REFERENCES "places" ("id") ON UPDATE NO ACTION ON DELETE CASCADE);
-- create index "turndown_place_id_day" to table: "turn_downs"
CREATE UNIQUE INDEX "turndown_place_id_day" ON "turn_downs" ("place_id", "day");
