# Data Model: Branches of a Place

## New table `branches`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | primary key |
| `place_id` | uuid | the place; deleted with it |
| `sort` | int | order in the form; unique per place |
| `area`, `area_key` | text | as on `places`; at most 60 characters |
| `maps_url` | text | empty or http(s), at most 2000 characters |
| `maps_place_id` | text | read from the link (feature 003) |
| `lat`, `lng`, `position_source` | | from the link (`link`) or an estimate (`place_id`), as in [feature 010](../010-nearby-places/data-model.md) |

A row has an area, a link or both. At most 20 per place. No change to `places`.

On the phone, the drafts of feature 031 also hold the branches.
