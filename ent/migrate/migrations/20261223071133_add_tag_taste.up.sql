-- modify "tags" table
ALTER TABLE "tags" ADD COLUMN "taste_ignored" boolean NOT NULL DEFAULT false;
