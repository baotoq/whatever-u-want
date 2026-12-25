# Data Model: A Backup Place Near the Date

No table changes.

| Existing | Use |
|---|---|
| `places.lat`, `lng`, `position_source` | Distance; an estimate when the source of either is `place_id` |
| `places.area_key` | Same area, when the distance is not known |
| `ratings.value` | `bad` by either partner drops a place, `good` by both puts it first within the area |
| `date_plans.turned_down` | Dropped for this date |
| `picks` of today | Dropped once left; the switch adds a row with `meal` of the replaced one |
| `picks.outcome = skipped` | With a later lock-in on the same day, no longer the last lock-in of a place |
