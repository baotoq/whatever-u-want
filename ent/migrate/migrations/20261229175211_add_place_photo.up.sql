-- modify "meal_photos" table
ALTER TABLE "meal_photos" ADD CONSTRAINT "meal_photos_check" CHECK (num_nonnulls(pick_id, place_id) = 1), ALTER COLUMN "pick_id" DROP NOT NULL, ADD COLUMN "place_id" uuid NULL, ADD CONSTRAINT "meal_photos_places_own_photo" FOREIGN KEY ("place_id") REFERENCES "places" ("id") ON UPDATE NO ACTION ON DELETE CASCADE;
-- create index "meal_photos_place_id_key" to table: "meal_photos"
CREATE UNIQUE INDEX "meal_photos_place_id_key" ON "meal_photos" ("place_id");
