-- reverse: create index "meal_photos_place_id_key" to table: "meal_photos"
DROP INDEX "meal_photos_place_id_key";
-- reverse: modify "meal_photos" table
ALTER TABLE "meal_photos" DROP CONSTRAINT "meal_photos_places_own_photo", DROP COLUMN "place_id", ALTER COLUMN "pick_id" SET NOT NULL, DROP CONSTRAINT "meal_photos_check";
