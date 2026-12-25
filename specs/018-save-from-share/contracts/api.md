# API: Save a Place from the Share Button

## For the shortcut

`POST /api/share` with `{"key": "wuw_…", "text": "…"}`, no session. `text` is whatever was shared, cut after 4000 characters. The answer is one
sentence in Vietnamese as `text/plain`:

| Status | When |
|---|---|
| 200 | Saved, already on the list, or no usable link |
| 400 | Not the JSON above |
| 401 | Key unknown, replaced or turned off |
| 429 | Too many lookups in an hour |
| 500 | Anything else |

## For the app, with a session

| Endpoint | Answer |
|---|---|
| `GET /api/share-key` | `{"key": {"createdAt": "…", "lastUsedAt": null}}`, or `{"key": null}` |
| `POST /api/share-key` | 201 `{"secret": "wuw_…"}`, the only time the key is shown; replaces the partner's old one |
| `DELETE /api/share-key` | 204 |
