# API: Regulars

All endpoints need a session. `<place>` is that of [feature 001](../../001-places-management/contracts/api.md), with `"regular": true|false`.

| Method & path | Success | Errors |
|---|---|---|
| `PUT /api/places/{id}/regular` | `200 <place>`; also sets the status to `been_there` | `404`, `409` if rejected |
| `DELETE /api/places/{id}/regular` | `200 <place>`; the status stays | `404`, `409` if rejected |
| `PUT /api/places/{id}/status` | As before; `want_to_try` also clears the mark | as before |

## Filters

| Endpoint | Parameter |
|---|---|
| `GET /api/places` | `regular=true`: regulars that are not rejected, together with the places of any given `status` |
| `POST /api/picker/suggest` | `filters.regular`, with the same meaning |

A value other than `true` or `false` in the query is `422`.
