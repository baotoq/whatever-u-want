DELETE FROM "tags"
WHERE "name_key" IN ('cay', 'lau', 'nuong', 'nhat', 'han', 'viet', 'chay', 'ca phe', 're', 'hen ho')
  AND NOT EXISTS (SELECT 1 FROM "tag_places" WHERE "tag_places"."tag_id" = "tags"."id");
