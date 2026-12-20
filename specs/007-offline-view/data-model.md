# Data Model: Offline Viewing

**Feature**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

No new table, column or migration. One new read endpoint and two device-side stores.

## Server: snapshot (read only)

Built per request from existing tables.

| Field | Source |
|---|---|
| `savedAt` | the request time |
| `partner` | the signed-in partner |
| `sessionExpiresAt` | the session's `expires_at` after this request's sliding update |
| `places` | every place with `removed_at IS NULL` (blacklisted included), with tags, active blacklist record and `lastPick` (latest pick and its partner); order `created_at DESC, id DESC` |
| `tags` | every tag, as `GET /api/tags` |
| `todayPick` | as `GET /api/picks/today`; shown offline only while its `UTC+7` date is today on the device |

## Device: `localStorage["wuw.snapshot"]`

The JSON of the snapshot above.

| Rule | Detail |
|---|---|
| Written | after each successful `GET /api/offline/snapshot`: when the list loads online (at most once a minute) and when the connection returns |
| Replaced | as a whole, never merged |
| Removed | on sign-out (online or offline); on start when `sessionExpiresAt` has passed; on a `401` from `/api/auth/me` |
| Read | only inside the signed-in layout, never on `/signin` |
| Size | about 1 KB a place; 500 places ≈ 0.5 MB |

## Device: `localStorage["wuw.signout-pending"]`

Set when a partner signs out without a connection. While set, the device counts as signed out
(no `/me` call, no snapshot). Cleared after the first successful `POST /api/auth/signout`, sent by
the connectivity ping or by `/signin` before signing in.

## Device: service worker caches

| Cache | Contents | Data? |
|---|---|---|
| `wuw-shell-<build>` | HTML of `/`, `/place`, `/pick`, `/signin`, `/missed`, `/history`, `/places/new`, `/removed`, `/tags`; manifest; icons | No place data (client-rendered pages) |
| `wuw-static-<build>` | `/_next/static/**` files | No |

`<build>` is stamped into `/sw.js` at build time; a new deploy installs a new worker that deletes
older `wuw-*` caches.

API responses are never cached by the worker.

## Derived: offline list

Feature 001's filter applied to `wuw.snapshot.places` (research R6): status, all selected tags,
area by folded key, search in folded name or dishes, blacklisted hidden by default, newest first.

## Derived: connectivity

| State | Turns on | Turns off |
|---|---|---|
| `offline` | a read fails with a network error or takes > 5 s; browser `offline` event | first successful `/api/health` (every 5 s while offline, and on `online`) |
| showing stored data | a screen renders snapshot data | the server's data for that screen arrives |
