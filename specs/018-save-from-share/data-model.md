# Data Model: Save a Place from the Share Button

## `share_keys` (new, at most one row per partner)

| Column | Type | Rules |
|---|---|---|
| `id` | bigint, PK | |
| `partner_id` | bigint, unique | FK to `partners` |
| `key_hash` | bytea, unique | SHA-256 of the key; the key itself is not stored |
| `created_at` | timestamptz | Set again when a new key replaces the old one |
| `last_used_at` | timestamptz, nullable | Empty after a new key |

Places saved this way are ordinary places with `created_by` of the key's partner.
