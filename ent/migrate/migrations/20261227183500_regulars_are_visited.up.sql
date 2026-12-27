-- a regular is a place they have been to
UPDATE "blacklist_entries" SET "previous_status" = 'been_there'
WHERE "restored_at" IS NULL AND "previous_status" = 'want_to_try'
  AND "place_id" IN (SELECT "id" FROM "places" WHERE "regular");
UPDATE "places" SET "status" = 'been_there' WHERE "regular" AND "status" = 'want_to_try';
