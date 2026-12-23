# Data Model: The App Learns the Couple's Taste

## `tags` (changed)

| Column | Type | Rules |
|---|---|---|
| `taste_ignored` | bool | Default false; true after "Đừng tính gu". On a merge the remaining tag keeps its own value |

`turn_downs` rows are now deleted after 180 days. For feature 014 still only the last 60 count.

## Learned taste (not stored)

Per tag: meals, days turned down, lean (-1…1, 0 when unknown). Signs come from the last 180 days and places that are not removed.
