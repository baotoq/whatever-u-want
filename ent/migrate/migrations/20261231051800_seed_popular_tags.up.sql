INSERT INTO "tags" ("id", "name", "name_key", "created_at") VALUES
  (gen_random_uuid(), 'cơm', 'com', now()),
  (gen_random_uuid(), 'món nước', 'mon nuoc', now()),
  (gen_random_uuid(), 'mì cay', 'mi cay', now()),
  (gen_random_uuid(), 'bánh mì', 'banh mi', now()),
  (gen_random_uuid(), 'gà rán', 'ga ran', now()),
  (gen_random_uuid(), 'pizza', 'pizza', now()),
  (gen_random_uuid(), 'ốc', 'oc', now()),
  (gen_random_uuid(), 'healthy', 'healthy', now())
ON CONFLICT ("name_key") DO NOTHING;
