# API: Where to Go After the Meal

The state that every endpoint under `/api/today` answers with has one more field, and `backups` get `mapsUrl` as well:

```json
{
  "stop": { "placeId": "…", "name": "Cà Phê Vợt", "area": "Phú Nhuận", "mapsUrl": "", "metres": 400, "exact": true }
}
```

`stop` is null without a meal for today, when that meal is at a café, or when none is close. `metres` and `exact` as in `backups`.

`POST /api/picker/suggest` answers as before; without `filters.tags` it only draws a café or dessert place when nothing else is left.
