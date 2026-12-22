-- modify "picks" table
ALTER TABLE "picks" ADD COLUMN "outcome" character varying NOT NULL DEFAULT 'pending';
-- create index "pick_outcome_picked_at" to table: "picks"
CREATE INDEX "pick_outcome_picked_at" ON "picks" ("outcome", "picked_at");
-- create "daily_suggestions" table
CREATE TABLE "daily_suggestions" ("id" character varying NOT NULL, "turned_down" jsonb NOT NULL, "place_id" uuid NULL, PRIMARY KEY ("id"), CONSTRAINT "daily_suggestions_places_place" FOREIGN KEY ("place_id") REFERENCES "places" ("id") ON UPDATE NO ACTION ON DELETE SET NULL);
-- lock-ins made before this feature change no status
UPDATE "picks" SET "outcome" = 'skipped';
