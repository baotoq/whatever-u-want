# Contract: Share From Other Apps

**Feature**: [spec.md](../spec.md) | **Model**: [data-model.md](../data-model.md)

No HTTP API change. The contract is between the Android share sheet, the manifest, the service
worker of feature 007 and three pages. Nothing about a share reaches the server.

## Manifest (`app/manifest.ts`, served as `/manifest.webmanifest`)

```json
"share_target": {
  "action": "/share",
  "method": "POST",
  "enctype": "multipart/form-data",
  "params": { "title": "title", "text": "text", "url": "url" }
}
```

## Service worker: `POST /share` (feature 007's worker, handler added here)

| Input | Behaviour |
|---|---|
| `multipart/form-data` with `title`, `text`, `url` (each optional) | write `{title, text, url, receivedAt}` to cache `wuw-share` at `/__share`; respond `303` to `/share`; no network request |

## `GET /share` (static client page, outside the signed-in layout)

| Input | Behaviour |
|---|---|
| a `wuw-share` entry with any non-empty field | move it to `wuw.share` in `localStorage`, delete the cache entry, `router.replace("/places/new?from=share")` |
| no entry or all empty | `router.replace("/places/new")` |

Shows only "Đang mở..." while it runs; never shows place data and never calls the API.

## `/places/new?from=share` (existing page, signed in)

| State | Behaviour |
|---|---|
| fresh `wuw.share` (< 24 h), no draft | remove `wuw.share`; open the form with `parseShare` values; show "Từ nội dung được share" and, when set, "Không thấy link nào" (`noLink`) and "Đã rút gọn cho vừa" (`truncated`) |
| fresh `wuw.share` and a non-empty `wuw.place-draft` | ask "Thay bằng nội dung vừa share?"; yes as above, no restores the draft and removes `wuw.share` |
| missing or stale `wuw.share` | remove it if stale; open the empty form; the draft is not restored |
| Maps link in the values | run the feature 003 lookup once, as for a paste |

Saving uses `POST /api/places` unchanged (feature 001 contract).

## `/signin` (existing page)

After a successful sign-in: `router.replace("/places/new?from=share")` when a fresh `wuw.share`
exists, otherwise `/` as today.
