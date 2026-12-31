INSERT INTO "tags" ("id", "kind", "name", "name_key", "created_at") VALUES
  (gen_random_uuid(), 'shopping', 'quần áo', 'quan ao', now()),
  (gen_random_uuid(), 'shopping', 'giày dép', 'giay dep', now()),
  (gen_random_uuid(), 'shopping', 'túi xách', 'tui xach', now()),
  (gen_random_uuid(), 'shopping', 'phụ kiện', 'phu kien', now()),
  (gen_random_uuid(), 'shopping', 'mỹ phẩm', 'my pham', now()),
  (gen_random_uuid(), 'shopping', 'trang sức', 'trang suc', now()),
  (gen_random_uuid(), 'shopping', 'quà', 'qua', now()),
  (gen_random_uuid(), 'shopping', 'đồ Tết', 'do tet', now()),
  (gen_random_uuid(), 'shopping', 'hoa', 'hoa', now()),
  (gen_random_uuid(), 'shopping', 'đồ trang trí', 'do trang tri', now()),
  (gen_random_uuid(), 'shopping', 'đồ gia dụng', 'do gia dung', now()),
  (gen_random_uuid(), 'shopping', 'trung tâm thương mại', 'trung tam thuong mai', now()),
  (gen_random_uuid(), 'shopping', 'chợ', 'cho', now()),
  (gen_random_uuid(), 'shopping', 'siêu thị', 'sieu thi', now()),
  (gen_random_uuid(), 'shopping', 'hay sale', 'hay sale', now())
ON CONFLICT ("kind", "name_key") DO NOTHING;
