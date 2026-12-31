-- modify "places" table
ALTER TABLE "places" ADD COLUMN "kind" character varying NOT NULL DEFAULT 'food';
-- drop index "tags_name_key_key" from table: "tags"
DROP INDEX "tags_name_key_key";
-- modify "tags" table
ALTER TABLE "tags" ADD COLUMN "kind" character varying NOT NULL DEFAULT 'food';
-- create index "tag_kind_name_key" to table: "tags"
CREATE UNIQUE INDEX "tag_kind_name_key" ON "tags" ("kind", "name_key");
