INSERT INTO "tags" ("id", "name", "name_key", "created_at") VALUES
  (gen_random_uuid(), 'cay', 'cay', now()),
  (gen_random_uuid(), 'lẩu', 'lau', now()),
  (gen_random_uuid(), 'nướng', 'nuong', now()),
  (gen_random_uuid(), 'nhật', 'nhat', now()),
  (gen_random_uuid(), 'hàn', 'han', now()),
  (gen_random_uuid(), 'việt', 'viet', now()),
  (gen_random_uuid(), 'chay', 'chay', now()),
  (gen_random_uuid(), 'cà phê', 'ca phe', now()),
  (gen_random_uuid(), 'rẻ', 're', now()),
  (gen_random_uuid(), 'hẹn hò', 'hen ho', now())
ON CONFLICT ("name_key") DO NOTHING;
