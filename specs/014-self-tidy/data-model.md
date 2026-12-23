# Data Model: The App Tidies Up by Itself

## `places` (changed)

| Column | Type | Rules |
|---|---|---|
| `tags_fill`, `area_fill` | enum `open`, `filled`, `closed` | Default `open`. `open` → `filled` by the app; any change by a partner → `closed` |
| `fill_checked` | bool | Default false; false again after an edit or a new position |

## `turn_downs` (new)

| Column | Type | Rules |
|---|---|---|
| `id` | uuid, PK | |
| `place_id` | uuid | FK to `places`, `ON DELETE CASCADE`; unique with `day` |
| `partner_id` | int | FK to `partners` |
| `day` | text | Day in Vietnam, `2026-12-23` |
| `turned_down_at` | timestamptz | Counts when newer than 60 days and than the place's last pick; older rows are deleted |
