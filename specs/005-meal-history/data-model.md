# Data Model: Meal History

**Feature**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

No new table, column, index or migration. The feature reads `picks`, `places`, `partners`, `tags`
and `place_tags`, and deletes rows from `picks`.

## Read from existing tables

| Table | Fields used | Why |
|---|---|---|
| `picks` | `id`, `place_id`, `picked_by`, `picked_at` | Timeline, summary, deletion; index `(picked_at)` serves the keyset order |
| `places` | `id`, `name`, `name_key`, `area`, `area_key`, `status`, `removed_at` | Entry view, top places and areas, markers |
| `partners` | `id`, `display_name` | Who locked in; both partners in the split |
| `tags`, `place_tags` | `name`, `name_key` | Top tags from the place's current tags |

## Derived: timeline entry

| Field | Rule |
|---|---|
| `id`, `at`, `by` | the pick's ID, `picked_at` (UTC), partner |
| `day` | `picked_at` as a `YYYY-MM-DD` date in `UTC+7` |
| "Chốt cuối" (client) | first entry of a `day`, in timeline order, whose place is not removed (research R3) |
| `place.removed` | `removed_at IS NOT NULL` |
| `place.restorable` | `removed_at > now - 30 days` |

Order: `picked_at DESC, id DESC`. Page size 30. Cursor: `picked_at` and `id` of the last entry.

## Derived: monthly summary

Month: `[first day 00:00 UTC+7, first day of next month 00:00 UTC+7)`.

| Field | Rule |
|---|---|
| `total` | picks in the month |
| `places` | distinct `place_id` |
| `topPlaces` | count per place; ties by `name_key`; at most 3 |
| `topAreas` | count per non-empty `area_key`; label = `area` of the group's latest pick; ties by key; at most 3 |
| `topTags` | +1 per pick per current tag of its place; ties by `name_key`; at most 3 |
| `partners` | count per partner, every partner listed, ordered by partner ID |
| `firstMonth` | month of `min(picked_at)` in `UTC+7`, or `null` with no picks |
| `currentMonth` | today's month in `UTC+7` |

Blacklisted and removed places count like any other (FR-014).

## Writes

`DELETE` of one `picks` row by ID. Nothing references `picks`, so no cascade. Today's pick,
`lastPick`, the 7-day weighting and "Nhớ quán cũ" all read `picks` live and change with it.
