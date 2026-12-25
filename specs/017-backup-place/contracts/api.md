# API: A Backup Place Near the Date

The state that every endpoint under `/api/today` answers with has one more field:

```json
{
  "backups": [
    { "placeId": "…", "name": "Bún Riêu", "area": "Quận 1", "metres": 312, "exact": true },
    { "placeId": "…", "name": "Lẩu Cô Ba", "area": "Quận 1", "metres": null, "exact": false }
  ]
}
```

At most two, empty without a meal for today. `metres` is null when only the area is shared; `exact` is false when a position is an estimate.

| Endpoint | Body | Effect |
|---|---|---|
| `POST /api/today/switch` | `{pickId, placeId}` | Makes `placeId` today's meal in place of the lock-in `pickId`. Nothing when that is no longer today's meal |

A blacklisted place gives 409, an unknown one 404. Taking it back is `DELETE /api/picks/{id}` with the new lock-in.
