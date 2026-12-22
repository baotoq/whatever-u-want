# Data Model: One-Tap Rating

**Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

## `ratings` (new)

| Column | Type | Rules |
|---|---|---|
| `id` | uuid, PK | |
| `place_id` | uuid | FK to `places` |
| `partner_id` | int | FK to `partners`; unique together with `place_id` |
| `value` | enum `good`, `ok`, `bad` | Ngon, Tạm, Dở |
| `rated_at` | timestamptz | |
| `pick_id` | uuid, nullable | The meal it was given for; FK to `picks`, `ON DELETE SET NULL` |
| `replaced` | enum as `value`, nullable | What it replaced when given for that meal |

| Event | Result |
|---|---|
| Face tapped on yesterday's line | Value set, `pick_id` = that meal, `replaced` = the value from before the meal |
| Face tapped in the detail view | Value set, no meal |
| Marked face tapped | Row deleted |
| "Không đi" | Rows of that meal: back to `replaced`, or deleted |
| Lock-in deleted in the history | Rating stays, without a meal |

Every place object gains `"ratings": [{"by": <partner>, "value": "good"}]`, also in the stored list of feature 007.
