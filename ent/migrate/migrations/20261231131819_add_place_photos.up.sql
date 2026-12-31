-- drop index "meal_photos_place_id_key" from table: "meal_photos"
DROP INDEX "meal_photos_place_id_key";
-- modify "meal_photos" table
ALTER TABLE "meal_photos" DROP CONSTRAINT "meal_photos_places_own_photo", ADD COLUMN "upload_key" uuid NULL, ADD COLUMN "cover_at" timestamptz NULL, ADD CONSTRAINT "meal_photos_places_own_photos" FOREIGN KEY ("place_id") REFERENCES "places" ("id") ON UPDATE NO ACTION ON DELETE CASCADE;
-- create index "mealphoto_place_id_upload_key" to table: "meal_photos"
CREATE UNIQUE INDEX "mealphoto_place_id_upload_key" ON "meal_photos" ("place_id", "upload_key");
