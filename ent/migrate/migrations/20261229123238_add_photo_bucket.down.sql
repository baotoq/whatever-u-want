DROP TRIGGER "note_dropped_photo" ON "meal_photos";
DROP FUNCTION note_dropped_photo();
-- reverse: create "dropped_photos" table
DROP TABLE "dropped_photos";
-- reverse: modify "meal_photos" table
ALTER TABLE "meal_photos" ALTER COLUMN "small" SET NOT NULL, ALTER COLUMN "large" SET NOT NULL;
