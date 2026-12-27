# HTTP API Contract: Places Management

**Feature**: [spec.md](../spec.md) | **Model**: [data-model.md](../data-model.md)

Every endpoint is a Go Route Handler under `app/api/**/route.go`. JSON in and out
(`Content-Type: application/json`), request bodies limited to 64 KiB, unknown JSON fields
rejected. Timestamps are RFC 3339 UTC.

## Conventions

- **Auth**: all endpoints require the `wuw_session` cookie except those marked *public*. A missing,
  unknown or expired session returns `401 {"error":"unauthenticated"}`.
- **Errors**: `{"error": "<code>", "fields": {"<field>": "<code>"}}`; `fields` only on `422`.
  Codes: `unauthenticated`, `invalid_credentials`, `locked`, `validation_failed`, `not_found`,
  `conflict`, `internal`.
- **Partial updates**: in `PATCH` bodies an omitted field is unchanged and `null` clears an optional
  field. `tags`, when present, is the complete desired list of tag names; tags that do not exist
  are created.
- **Partner reference** in responses: `{"id": 1, "displayName": "Bảo"}`.

## Place object

```json
{
  "id": "0193f6c4-...",
  "name": "Phở Thìn",
  "dishes": "phở tái lăn",
  "area": "Quận 1",
  "priceBand": "under_100k",
  "mapsUrl": "https://maps.app.goo.gl/...",
  "note": "đông vào trưa",
  "status": "want_to_try",
  "tags": [{"id": "...", "name": "việt"}],
  "blacklist": null,
  "createdBy": {"id": 1, "displayName": "Bảo"},
  "createdAt": "2026-12-20T10:00:00Z",
  "updatedBy": {"id": 2, "displayName": "..."},
  "updatedAt": "2026-12-20T10:05:00Z",
  "removedAt": null
}
```

`blacklist` is `null` unless `status` is `blacklisted`:
`{"by": <partner>, "at": "...", "reason": "nước dùng nhạt", "previousStatus": "been_there"}`.

## Auth

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `POST /api/auth/signin` *(public)* | `{"passcode":"..."}` | `204`, sets `wuw_session` | `401 invalid_credentials`, `429 locked` with `{"retryAfter":"<RFC 3339>"}` (shared lock, FR-002b) |
| `POST /api/auth/signout` | | `204`, deletes session, expires cookie | |
| `GET /api/auth/me` | | `200 {"partner": <partner>}` | `401` |

## Places

| Method & path | Body / query | Success | Errors |
|---|---|---|---|
| `GET /api/places` | `status` (repeatable), `tag` (repeatable, all must match), `area`, `price` (repeatable), `q`, `regular` (`true`/`false`, default `false`; `true` keeps regulars that are not blacklisted, together with the places of any given `status`), `includeBlacklisted` (`true`/`false`, default `false`) | `200 {"items":[<place>]}` newest first | `422` bad filter value |
| `POST /api/places` | `{"name", "dishes"?, "area"?, "priceBand"?, "mapsUrl"?, "note"?, "tags"?: ["cay"]}` | `201 <place>` with `status` `want_to_try` | `422` |
| `GET /api/places/check-name?name=` | | `200 {"duplicates":[{"id","name","status","removedAt"}]}` | |
| `GET /api/places/removed` | | `200 {"items":[<place>]}` removed in the last 30 days, newest removal first | |
| `GET /api/places/{id}` | | `200 <place>` | `404` (also for hidden places) |
| `PATCH /api/places/{id}` | any of the create fields | `200 <place>` | `404`, `422` |
| `DELETE /api/places/{id}` | | `204`, sets `removedAt` | `404` |
| `POST /api/places/{id}/restore` | | `200 <place>` | `404` if not removed or removed over 30 days ago |
| `PUT /api/places/{id}/status` | `{"status":"want_to_try"\|"been_there"}` | `200 <place>`; `want_to_try` also ends being a regular | `404`, `409` if currently blacklisted (restore first), `422` for `blacklisted` |
| `POST /api/places/{id}/blacklist` | `{"reason"?: "..."}` | `200 <place>` | `404`, `409` if already blacklisted, `422` |
| `DELETE /api/places/{id}/blacklist` | | `200 <place>` back to `previousStatus` | `404`, `409` if not blacklisted |

## Areas

| Method & path | Query | Success |
|---|---|---|
| `GET /api/areas` | `q` (optional prefix) | `200 {"items":["Quận 1","Thảo Điền"]}` distinct areas of active places, matched on the folded form, at most 10 |

## Tags

| Method & path | Body / query | Success | Errors |
|---|---|---|---|
| `GET /api/tags` | | `200 {"items":[{"id","name","placeCount"}]}` by name | |
| `POST /api/tags` | `{"name"}` | `201 <tag>`, or `200 <existing tag>` if the folded name exists | `422` |
| `PATCH /api/tags/{id}` | `{"name", "merge"?: true}` | `200 <tag>` | `404`, `409 {"error":"conflict","target":<tag>}` when the name belongs to another tag and `merge` is not `true`, `422` |
| `DELETE /api/tags/{id}` | | `204` | `404` |

## Health

| Method & path | Success | Errors |
|---|---|---|
| `GET /api/health` *(public)* | `200 {"status":"ok"}` | `503 {"status":"unhealthy"}` |

The spike's `GET /api/hello` is removed and `/api/health` stops returning the Postgres version.
