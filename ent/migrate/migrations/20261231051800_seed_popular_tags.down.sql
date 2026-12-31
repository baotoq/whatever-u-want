DELETE FROM "tags"
WHERE "name_key" IN ('com', 'mon nuoc', 'mi cay', 'banh mi', 'ga ran', 'pizza', 'oc', 'healthy')
  AND NOT EXISTS (SELECT 1 FROM "tag_places" WHERE "tag_places"."tag_id" = "tags"."id");
