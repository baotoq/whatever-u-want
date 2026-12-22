-- reverse: create "daily_suggestions" table
DROP TABLE "daily_suggestions";
-- reverse: create index "pick_outcome_picked_at" to table: "picks"
DROP INDEX "pick_outcome_picked_at";
-- reverse: modify "picks" table
ALTER TABLE "picks" DROP COLUMN "outcome";
