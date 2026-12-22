-- create "meal_photos" table
CREATE TABLE "meal_photos" ("id" uuid NOT NULL, "added_at" timestamptz NOT NULL, "large" bytea NOT NULL, "small" bytea NOT NULL, "bytes" bigint NOT NULL, "added_by" bigint NOT NULL, "pick_id" uuid NOT NULL, PRIMARY KEY ("id"), CONSTRAINT "meal_photos_partners_added_photos" FOREIGN KEY ("added_by") REFERENCES "partners" ("id") ON UPDATE NO ACTION ON DELETE NO ACTION, CONSTRAINT "meal_photos_picks_photo" FOREIGN KEY ("pick_id") REFERENCES "picks" ("id") ON UPDATE NO ACTION ON DELETE CASCADE);
-- create index "meal_photos_pick_id_key" to table: "meal_photos"
CREATE UNIQUE INDEX "meal_photos_pick_id_key" ON "meal_photos" ("pick_id");
