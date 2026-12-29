-- modify "meal_photos" table
ALTER TABLE "meal_photos" ALTER COLUMN "large" DROP NOT NULL, ALTER COLUMN "small" DROP NOT NULL;
-- create "dropped_photos" table
CREATE TABLE "dropped_photos" ("id" uuid NOT NULL, PRIMARY KEY ("id"));
-- note the photos to delete from the bucket, also when they go with their lock-in
CREATE FUNCTION note_dropped_photo() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "dropped_photos" ("id") VALUES (OLD."id") ON CONFLICT DO NOTHING;
  RETURN NULL;
END;
$$;
CREATE TRIGGER "note_dropped_photo" AFTER DELETE ON "meal_photos" FOR EACH ROW WHEN (OLD."large" IS NULL) EXECUTE FUNCTION note_dropped_photo();
