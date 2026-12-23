# Data Model: Paste to Save

## `place_pictures` (new)

| Column | Type | Rules |
|---|---|---|
| `id` | uuid, PK | In the picture's address |
| `place_id` | uuid, unique | FK to `places`, `ON DELETE CASCADE` |
| `large`, `small` | bytea | JPEG, longest side ≤ 1600 and ≤ 320 px |
| `bytes` | int | Both sizes; all covers together ≤ 100 MB |

Every place object gains `"picture": "/api/photos/<id>" | "/api/pictures/<id>" | null`; `?size=small` gives the small one.
