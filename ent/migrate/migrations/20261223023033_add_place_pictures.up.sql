-- create "place_pictures" table
CREATE TABLE "place_pictures" ("id" uuid NOT NULL, "large" bytea NOT NULL, "small" bytea NOT NULL, "bytes" bigint NOT NULL, "place_id" uuid NOT NULL, PRIMARY KEY ("id"), CONSTRAINT "place_pictures_places_picture" FOREIGN KEY ("place_id") REFERENCES "places" ("id") ON UPDATE NO ACTION ON DELETE CASCADE);
-- create index "place_pictures_place_id_key" to table: "place_pictures"
CREATE UNIQUE INDEX "place_pictures_place_id_key" ON "place_pictures" ("place_id");
