DELETE FROM "tags"
WHERE "kind" = 'shopping'
  AND "name_key" IN ('quan ao', 'giay dep', 'tui xach', 'phu kien', 'my pham', 'trang suc', 'qua', 'do tet', 'hoa', 'do trang tri', 'do gia dung', 'trung tam thuong mai', 'cho', 'sieu thi', 'hay sale')
  AND NOT EXISTS (SELECT 1 FROM "tag_places" WHERE "tag_places"."tag_id" = "tags"."id");
