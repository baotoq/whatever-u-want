DELETE FROM "tags"
WHERE "name_key" IN ('thai', 'trung hoa', 'mon au', 'hai san', 'buffet', 'an vat', 'do ngot', 'tra sua', 'nhau', 'an sang', 'an khuya', 'view dep', 'yen tinh', 'may lanh', 'ngoai troi', 'via he', 'sang trong', 'gia dinh', 'nhom dong', 'de dau xe')
  AND NOT EXISTS (SELECT 1 FROM "tag_places" WHERE "tag_places"."tag_id" = "tags"."id");
