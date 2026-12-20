-- reverse: create "signin_locks" table
DROP TABLE "signin_locks";
-- reverse: modify "partners" table
ALTER TABLE "partners" ADD COLUMN "locked_until" timestamptz NULL, ADD COLUMN "first_failed_at" timestamptz NULL, ADD COLUMN "failed_attempts" bigint NOT NULL DEFAULT 0;
