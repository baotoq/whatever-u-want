-- reverse: create index "share_keys_partner_id_key" to table: "share_keys"
DROP INDEX "share_keys_partner_id_key";
-- reverse: create index "share_keys_key_hash_key" to table: "share_keys"
DROP INDEX "share_keys_key_hash_key";
-- reverse: create "share_keys" table
DROP TABLE "share_keys";
