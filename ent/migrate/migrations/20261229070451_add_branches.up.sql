-- create "branches" table
CREATE TABLE "branches" ("id" uuid NOT NULL, "sort" bigint NOT NULL, "area" character varying NOT NULL DEFAULT '', "area_key" character varying NOT NULL DEFAULT '', "maps_url" character varying NOT NULL DEFAULT '', "maps_place_id" character varying NOT NULL DEFAULT '', "lat" double precision NULL, "lng" double precision NULL, "position_source" character varying NULL, "place_id" uuid NOT NULL, PRIMARY KEY ("id"), CONSTRAINT "branches_places_branches" FOREIGN KEY ("place_id") REFERENCES "places" ("id") ON UPDATE NO ACTION ON DELETE CASCADE);
-- create index "branch_area_key" to table: "branches"
CREATE INDEX "branch_area_key" ON "branches" ("area_key");
-- create index "branch_maps_place_id" to table: "branches"
CREATE INDEX "branch_maps_place_id" ON "branches" ("maps_place_id");
-- create index "branch_place_id_sort" to table: "branches"
CREATE UNIQUE INDEX "branch_place_id_sort" ON "branches" ("place_id", "sort");
