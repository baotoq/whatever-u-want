-- reverse: create index "mealphoto_place_id_upload_key" to table: "meal_photos"
DROP INDEX "mealphoto_place_id_upload_key";
-- reverse: modify "meal_photos" table
ALTER TABLE "meal_photos" DROP CONSTRAINT "meal_photos_places_own_photos", DROP COLUMN "cover_at", DROP COLUMN "upload_key", ADD CONSTRAINT "meal_photos_places_own_photo" FOREIGN KEY ("place_id") REFERENCES "places" ("id") ON UPDATE NO ACTION ON DELETE CASCADE;
-- reverse: drop index "meal_photos_place_id_key" from table: "meal_photos"
CREATE UNIQUE INDEX "meal_photos_place_id_key" ON "meal_photos" ("place_id");
