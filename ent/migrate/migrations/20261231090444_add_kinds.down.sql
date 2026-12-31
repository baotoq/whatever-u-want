-- reverse: create index "tag_kind_name_key" to table: "tags"
DROP INDEX "tag_kind_name_key";
-- names may repeat between kinds, and the index below does not allow that
DELETE FROM "tags" WHERE "kind" <> 'food';
-- reverse: modify "tags" table
ALTER TABLE "tags" DROP COLUMN "kind";
-- reverse: drop index "tags_name_key_key" from table: "tags"
CREATE UNIQUE INDEX "tags_name_key_key" ON "tags" ("name_key");
-- reverse: modify "places" table
ALTER TABLE "places" DROP COLUMN "kind";
