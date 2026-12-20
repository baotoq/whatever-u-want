-- create "picks" table
CREATE TABLE "picks" ("id" uuid NOT NULL, "picked_at" timestamptz NOT NULL, "picked_by" bigint NOT NULL, "place_id" uuid NOT NULL, PRIMARY KEY ("id"), CONSTRAINT "picks_partners_picks" FOREIGN KEY ("picked_by") REFERENCES "partners" ("id") ON UPDATE NO ACTION ON DELETE NO ACTION, CONSTRAINT "picks_places_picks" FOREIGN KEY ("place_id") REFERENCES "places" ("id") ON UPDATE NO ACTION ON DELETE NO ACTION);
-- create index "pick_picked_at" to table: "picks"
CREATE INDEX "pick_picked_at" ON "picks" ("picked_at");
-- create index "pick_place_id_picked_at" to table: "picks"
CREATE INDEX "pick_place_id_picked_at" ON "picks" ("place_id", "picked_at");
