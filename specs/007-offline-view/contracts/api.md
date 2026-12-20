# Contract: Offline Viewing

**Feature**: [spec.md](../spec.md) | **Model**: [data-model.md](../data-model.md)

Same conventions as [feature 001](../../001-places-management/contracts/api.md): JSON, session
cookie required, errors as `{"error", "fields"?}`, `Cache-Control: no-store`.

## New endpoint

| Method & path | Success | Errors |
|---|---|---|
| `GET /api/offline/snapshot` | `200` snapshot | `401` without a session |

```json
{
  "savedAt": "2026-12-20T11:42:00Z",
  "partner": {"id": 1, "displayName": "Anh"},
  "sessionExpiresAt": "2027-01-19T11:42:00Z",
  "places": [<place with tags, blacklist and lastPick>],
  "tags": [{"id": "…", "name": "cay"}],
  "todayPick": <pick> | null
}
```

## Changed endpoint

| Endpoint | Change |
|---|---|
| `GET /api/auth/me` | gains `"sessionExpiresAt"` next to `"partner"`; additive |

## Service worker (`/sw.js`, production builds only)

| Request | Answer |
|---|---|
| navigation to `/`, `/place`, `/pick`, `/signin`, `/missed`, `/history`, `/places/new`, `/removed`, `/tags` (any query) | cached HTML at once, refreshed in the background; network if not cached |
| any other navigation | network; if that fails, the cached `/` |
| `GET /_next/static/**` | cache, else network and store |
| anything else, including `/api/**` | network, untouched |

`/sw.js` is served with `Cache-Control: no-cache, no-store, must-revalidate` and carries a build
ID, so each deploy installs a new worker.

## Route change

| Old | New |
|---|---|
| `/places/{id}` (detail) | `/place?id={id}`; `app/(app)/places/[id]/page.tsx` becomes a client page that replaces the URL (not a `next.config` redirect, which would catch `/places/new`) |
| `/places/{id}/edit` | unchanged (online only) |
