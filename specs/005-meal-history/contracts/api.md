# HTTP API Contract: Meal History

**Feature**: [spec.md](../spec.md) | **Model**: [data-model.md](../data-model.md)

Same conventions as [feature 001](../../001-places-management/contracts/api.md): JSON in and out,
every endpoint needs the `wuw_session` cookie, errors as `{"error", "fields"?}`,
`Cache-Control: no-store`, served by the existing catch-all `app/api/[...path]/route.go` through
`internal/api`. Register the new routes before any `/api/picks/{id}` pattern that could shadow
them (`/api/picks/today` and `/api/picks/summary` are literal paths and win over `{id}` in
`http.ServeMux`).

## Timeline

| Method & path | Query | Success | Errors |
|---|---|---|---|
| `GET /api/picks` | `before`? opaque cursor from `next` | `200 {"items": [<entry>], "next": "<cursor>" \| null, "today": "2026-12-20"}` | `422` with `fields.before = "invalid"` for a malformed cursor |

```json
{
  "id": "0194a1b2-...",
  "at": "2026-12-20T11:30:00Z",
  "by": {"id": 1, "displayName": "Anh"},
  "day": "2026-12-20",
  "place": {
    "id": "0194a1b2-...",
    "name": "Phở Thìn",
    "area": "Quận 1",
    "status": "blacklisted",
    "removed": false,
    "restorable": false
  }
}
```

- At most 30 items, newest first (`at` desc, then `id` desc).
- `next` is `null` on the last page.
- `day` is the Vietnam (`UTC+7`) date of `at`; `today` is today's Vietnam date. The client groups
  by `day`, labels "Hôm nay"/"Hôm qua" against `today`, and marks the first entry of each day whose
  place is not removed as "Chốt cuối".
- `restorable` is `true` only when `removed` is `true` and the place is still within its 30-day
  restore window.

## Monthly summary

| Method & path | Query | Success | Errors |
|---|---|---|---|
| `GET /api/picks/summary` | `month`? `YYYY-MM`, default the current month in `UTC+7` | `200 <summary>` | `422` with `fields.month = "invalid"` when malformed or after the current month |

```json
{
  "month": "2026-12",
  "firstMonth": "2026-12",
  "currentMonth": "2026-12",
  "total": 6,
  "places": 3,
  "topPlaces": [{"id": "0194...", "name": "Phở Thìn", "count": 3}],
  "topAreas": [{"name": "Quận 1", "count": 4}],
  "topTags": [{"name": "phở", "count": 3}],
  "partners": [{"id": 1, "displayName": "Anh", "count": 4}, {"id": 2, "displayName": "Em", "count": 2}]
}
```

- `firstMonth` is `null` when there is no pick at all.
- Top lists hold at most 3 entries; may be empty.

## Delete a lock-in

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `DELETE /api/picks/{id}` | | `204` | `404` when the ID is not a UUID or the pick no longer exists |

## Unchanged, but affected

`GET /api/picks/today`, the place's `lastPick`, `POST /api/picker/suggest` weighting and
`GET /api/places/missed` read picks live, so a deleted lock-in disappears from them with no change
to their code.
