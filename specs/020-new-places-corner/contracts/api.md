# API: New Places This Week

All endpoints need a session.

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `GET /api/reviewers` | | `200 <list>`; settles this week's reviewer | |
| `POST /api/reviewers` | `{"text": "@name or a link"}` | `201 <list>` | `422` on `text`: `not_a_profile`, `unreachable`, `exists`, `too_many`; `429` when the limit for lookups is used up |
| `DELETE /api/reviewers/{id}` | | `204` | `404` |

```json
{ "items": [{ "id": "…", "handle": "ansapsaigon", "addedBy": "Anh" }], "thisWeek": "…" }
```

`thisWeek` is null when the list is empty.

## TikTok's frame (not documented by TikTok)

`https://www.tiktok.com/embed/@<handle>?lang=<vi-VN or en>`, in a frame named `__tt_embed__<handle>`. It sends messages as JSON text:

| Field | The app |
|---|---|
| `height` | shows the frame with this height |
| `link` | opens the address in it, or in its `dl` parameter, in a new tab, only when it is on `www.tiktok.com` |

Messages from any other origin or frame are ignored.
