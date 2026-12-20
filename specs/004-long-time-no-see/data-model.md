# Data Model: "Lâu rồi chưa ăn"

**Feature**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

No new table, column, index or migration. The feature reads the `places` table (feature 001) and
the `picks` table (feature 002), and adds picks through the existing lock-in.

## Read from existing tables

| Table | Fields used | Why |
|---|---|---|
| `places` | `id`, `status`, `removed_at`, `created_at`, `name_key` | Who can be long unpicked, the fallback reference time, the list order |
| `picks` | `place_id`, `picked_at` | Latest lock-in per place (R3); index `(place_id, picked_at)` already exists |

## Derived: gap

Computed per request, never stored (FR-004).

| Field | Rule |
|---|---|
| `ref` | `max(picks.picked_at)` for the place; `places.created_at` if the place has no pick |
| `neverPicked` | the place has no pick |
| `days` | calendar days in `UTC+7` from the date of `ref` to today's date |
| long unpicked | `status = been_there` and `removed_at IS NULL` and `days > 30` |
| recent (feature 002, unchanged) | `max(picks.picked_at) > now - 7 × 24 h` |

## Derived: picker weight

| Condition, first match wins | Weight |
|---|---|
| recent | 1 |
| long unpicked | 4 |
| otherwise | 2 |

Eligibility is unchanged (feature 002): not removed, not blacklisted, inside the active filters,
not skipped in the current round.

## Derived: "Nhớ quán cũ" list

Every long-unpicked place, ordered by `days` descending, then `name_key` ascending, then `id`.

## Place object (API)

Gains `longUnpicked: {days, neverPicked} | null` (see [contracts/api.md](./contracts/api.md)).

## Writes

None beyond feature 002: locking in from the list inserts one `picks` row through `picker.Lock`
(place, partner, time), which makes the place recent and drops it from the list.
