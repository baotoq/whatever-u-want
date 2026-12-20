-- reverse: create "lookup_quota" table
DROP TABLE "lookup_quota";
-- reverse: create index "place_maps_place_id" to table: "places"
DROP INDEX "place_maps_place_id";
-- reverse: modify "places" table
ALTER TABLE "places" DROP COLUMN "maps_place_id";
