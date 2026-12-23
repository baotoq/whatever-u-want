-- reverse: create index "turndown_place_id_day" to table: "turn_downs"
DROP INDEX "turndown_place_id_day";
-- reverse: create "turn_downs" table
DROP TABLE "turn_downs";
-- reverse: modify "places" table
ALTER TABLE "places" DROP COLUMN "fill_checked", DROP COLUMN "area_fill", DROP COLUMN "tags_fill";
