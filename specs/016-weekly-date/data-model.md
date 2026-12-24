# Data Model: The Place for This Week's Date

## `date_plans` (new, at most one row)

| Column | Type | Rules |
|---|---|---|
| `id` | int, PK | Always 1 |
| `started_on` | text | Day in Vietnam, `2026-12-24`, on which this plan began |
| `place_id` | uuid, nullable | FK to `places`, `ON DELETE SET NULL`; null when everything was turned down |
| `turned_down` | json | `[{placeId, name, by}]`, in order |
| `day` | text, nullable | Planned day; null when no day is known |
| `meal` | enum `lunch`, `dinner` | Default `dinner` |
| `locked_by` | int, nullable | FK to `partners`; set together with `locked_at` |
| `locked_at` | timestamptz, nullable | Only while the day is still ahead |

States: open → locked in (for a later day) → pick created, open again → started over once the plan has ended. "Chốt" for today creates the pick
at once.

A plan has ended when there was a meal on or after `day` (or `started_on`, if open), when there was one at `place_id` since `started_on`, or
when the Sunday after `day` is over.

## `picks` (changed)

| Column | Type | Rules |
|---|---|---|
| `meal` | enum `lunch`, `dinner`, nullable | From the plan; null for lock-ins from the picker for today |
| `agreed_at` | timestamptz, nullable | When it was locked in ahead; `picked_at` is then the start of its day |

## `daily_suggestions`

No longer used. The table stays for one release and is dropped by a later migration.

## Worked out, not stored

- Usual weekday and meal: from final picks of the last 8 weeks. Kinds of food: from a place's name, dishes and tags.
