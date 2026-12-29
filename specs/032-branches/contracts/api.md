# API: Branches of a Place

No new endpoint. `<place>` is that of [feature 001](../../001-places-management/contracts/api.md), with

```json
"branches": [{"id": "…", "area": "Quận 3", "mapsUrl": "https://…", "position": {"lat": 10.78, "lng": 106.68, "exact": true, "by": null}}]
```

`position` may be `null`. The first address stays in `area`, `mapsUrl` and `position` of the place.

| Endpoint | Change |
|---|---|
| `POST /api/places`, `PATCH /api/places/{id}` | `branches`: `[{"id"?, "area", "mapsUrl", "mapsPlaceId"?, "position"?}]`, the whole list in order. Missing in `PATCH`: unchanged |
| `GET /api/places?area=`, `POST /api/picker/suggest` | an area matches any branch |
| `GET /api/areas` | includes the areas of branches |
| `POST /api/maps/lookup` | `matches` includes places with a branch at that link |

`422` with `fields.branches`: `invalid`, `too_long`, `repeated` (the same link twice in the place) or `too_many`.
