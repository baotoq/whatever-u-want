# Data Model: Share From Other Apps

**Feature**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

No server-side data: no table, column, endpoint or migration. Shared content lives only in the
browser until the partner saves the place through the existing `POST /api/places`.

## Device storage

| Key | Storage | Value | Lifetime |
|---|---|---|---|
| `wuw-share` cache, entry `/__share` | Cache Storage (written by the service worker) | JSON `{title, text, url, receivedAt}` | Written on `POST /share`; read and deleted by the `/share` page |
| `wuw.share` | `localStorage` | `{title: string, text: string, url: string, receivedAt: number}` (ms since epoch) | Written by `/share`; removed on save, on "Không" in the replace prompt, when "Thêm quán" opens without `from=share`, and when older than 24 h |
| `wuw.place-draft` | `sessionStorage` | the "Thêm quán" form values (`PlaceInput`) | Written while typing on `/places/new`; removed on save, on in-app navigation away (unmount), and when replaced by a share; read only with `?from=share` |

## Derived: form values from a share (`parseShare`)

| Output | Rule (research R2) |
|---|---|
| `mapsUrl` | first link accepted by `looksLikeMapsLink`, unchanged; else empty |
| `name` | with a Maps link: first non-empty line of the text before it, else `title`; kept only if it has a letter or digit; at most 120 code points |
| `note` | remaining text, then the other links one per line; at most 1000 code points, text cut first, links never cut |
| `truncated` | `true` when the name or note was cut |
| `noLink` | `true` when no link was found |

Every other field starts empty, as in "Thêm quán". Saving follows feature 001 unchanged (status
"muốn thử", partner and time recorded).

## Manifest

`share_target`: `action "/share"`, `method "POST"`, `enctype "multipart/form-data"`, params
`title`, `text`, `url`. No `files`. Requires feature 007's service worker.
