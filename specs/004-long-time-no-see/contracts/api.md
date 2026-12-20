# HTTP API Contract: "Lâu rồi chưa ăn"

**Feature**: [spec.md](../spec.md) | **Model**: [data-model.md](../data-model.md)

Same conventions as [feature 001](../../001-places-management/contracts/api.md): JSON in and out,
every endpoint needs the `wuw_session` cookie, errors as `{"error", "fields"?}`, served by the
existing catch-all `app/api/[...path]/route.go` through `internal/api`.

## New endpoint

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `GET /api/places/missed` | | `200 {"items": [<place>]}` | `401` without a session |

- `items`: every long-unpicked place (research R1), longest gap first, then by name, then by ID.
  Empty array when none qualifies.
- Each item has `longUnpicked` filled, `tags` loaded, and `lastPick: null` (list convention of
  feature 002).
- Never cached: `Cache-Control: no-store`.
- Registered before `GET /api/places/{id}`, like `/api/places/removed`.

## Change to the place object

Every `<place>` gains one field:

```json
"longUnpicked": {"days": 45, "neverPicked": false}
```

- Filled wherever `lastPick` is filled (single-place responses: `GET`, `PATCH` and the action
  endpoints under `/api/places/{id}`, suggestions and picks) and in `GET /api/places/missed`.
- `null` when the place is not long unpicked, and in the other list responses.
- `neverPicked: true` means the place was never locked in; `days` then counts from the date it was
  added.
- Additive; existing clients ignore it.

## Changed behaviour, same shape

| Endpoint | Change |
|---|---|
| `POST /api/picker/suggest` | Long-unpicked places are twice as likely as normal ones (weights 1 / 2 / 4, research R2). Request and response shapes are unchanged; the returned `place` carries `longUnpicked`. |

## Reused endpoints

| Action on "Nhớ quán cũ" | Endpoint |
|---|---|
| "Chốt quán này" | `POST /api/picks` with `{"placeId"}` (feature 002): `201`, or `404` removed, `409` blacklisted |
| Open the place | `GET /api/places/{id}` through the detail page |
