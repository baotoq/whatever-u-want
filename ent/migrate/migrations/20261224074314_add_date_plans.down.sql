-- reverse: create "date_plans" table
DROP TABLE "date_plans";
-- reverse: modify "picks" table
ALTER TABLE "picks" DROP COLUMN "agreed_at", DROP COLUMN "meal";
