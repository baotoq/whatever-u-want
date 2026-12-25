-- reverse: drop "daily_suggestions" table
CREATE TABLE "daily_suggestions" ("id" character varying NOT NULL, "turned_down" jsonb NOT NULL, "place_id" uuid NULL, PRIMARY KEY ("id"), CONSTRAINT "daily_suggestions_places_place" FOREIGN KEY ("place_id") REFERENCES "places" ("id") ON UPDATE NO ACTION ON DELETE SET NULL);
