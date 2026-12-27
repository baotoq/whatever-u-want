-- create "reviewers" table
CREATE TABLE "reviewers" ("id" uuid NOT NULL, "handle" character varying NOT NULL, "shown_week" character varying NOT NULL DEFAULT '', "added_at" timestamptz NOT NULL, "added_by" bigint NOT NULL, PRIMARY KEY ("id"), CONSTRAINT "reviewers_partners_added_reviewers" FOREIGN KEY ("added_by") REFERENCES "partners" ("id") ON UPDATE NO ACTION ON DELETE NO ACTION);
-- create index "reviewers_handle_key" to table: "reviewers"
CREATE UNIQUE INDEX "reviewers_handle_key" ON "reviewers" ("handle");
