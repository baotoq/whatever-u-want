# HTTP API Contract: "Hôm nay ăn gì?" Picker

**Feature**: [spec.md](../spec.md) | **Model**: [data-model.md](../data-model.md)

Same conventions as [feature 001](../../001-places-management/contracts/api.md): JSON in and out,
bodies limited to 64 KiB, unknown fields rejected, every endpoint needs the `wuw_session` cookie,
errors as `{"error", "fields"?}`. All endpoints are served by the existing catch-all
`app/api/[...path]/route.go` through `internal/api`.

## Pick object

```json
{
  "id": "0194a1b2-...",
  "place": <place>,
  "by": {"id": 1, "displayName": "Anh"},
  "at": "2026-12-20T11:30:00Z"
}
```

## Picker

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `POST /api/picker/suggest` | `{"filters"?: {"status"?: ["want_to_try"\|"been_there"], "tags"?: ["cay"], "area"?: "quận 1", "price"?: ["under_100k"], "regular"?: true}, "exclude"?: ["<place id>"]}` | `200 {"place": <place> \| null, "poolSize": n, "remaining": m}` | `422` bad filter value, `blacklisted` status, more than 500 `exclude` IDs or an ID that is not a UUID |

- `poolSize`: eligible places matching the filters, ignoring `exclude`.
- `remaining`: eligible places not in `exclude`, counting the returned place.
- `place` is `null` when `remaining` is `0`. The client tells apart:
  - `poolSize = 0`: nothing to pick from (no places, or filters match none).
  - `poolSize > 0`, `remaining = 0`: every eligible place was skipped in this round.
- Recently picked places are half as likely to be returned (research R2).
- Never cached: `Cache-Control: no-store`.

## Picks

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `POST /api/picks` | `{"placeId": "<uuid>"}` | `201 <pick>` | `404` place unknown or removed, `409` place is blacklisted, `422` missing or invalid `placeId` |
| `GET /api/picks/today` | | `200 {"pick": <pick> \| null}`, latest pick of today in `UTC+7` whose place is not removed | |

## Change to the place object (feature 001)

Every `<place>` gains one field:

```json
"lastPick": {"by": {"id": 1, "displayName": "Anh"}, "at": "2026-12-20T11:30:00Z"}
```

`lastPick` is filled on single-place responses (`GET`, `PATCH` and the action endpoints under
`/api/places/{id}`, suggestions and picks) and is `null` in list responses and when the place was
never locked in. It is additive; existing clients ignore it.

## Reused endpoints

| Action in the picker | Endpoint (feature 001) |
|---|---|
| "Đã ăn rồi" | `PUT /api/places/{id}/status` with `{"status":"been_there"}` |
| "Chê" | `POST /api/places/{id}/blacklist` with `{"reason"?}` |
| Reload the current suggestion after a page reload | `GET /api/places/{id}`; on `404` or a blacklisted place, suggest again |
| Filter options | `GET /api/tags`, `GET /api/areas` |
