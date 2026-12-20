---

description: "Task list for 007-offline-view"
---

# Tasks: Offline Viewing

**Input**: Design documents from `/specs/007-offline-view/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md)

**Tests**: Included where Constitution V requires them (research R9): one Go integration test
for the snapshot, and a Playwright project on a production build for the worker, the privacy
rules and the offline filter. Timings on a slow connection are checked by hand. Every test uses
`// Arrange`, `// Act`, `// Assert` comments.

**Organization**: Tasks are grouped by user story so each story can be implemented and checked on
its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Paths are relative to the repository root (single Next.js project, Go module at the root)

## Phase 1: Setup and spike (Shared Infrastructure)

**Purpose**: Prove the two assumptions the plan rests on before building on them (plan Delivery
step 1)

- [X] T001 Spike, uncommitted and removed afterwards: a minimal `public/sw.js` that caches `/` and `/places/new` and `/_next/static/**`, registered in a production build (`pnpm exec next build && pnpm exec next start`); with Chrome devtools offline, confirm (a) reloading `/` is answered by the worker and (b) clicking an in-app `Link` to `/places/new` falls back to a full load answered from the cache; with a Playwright script, confirm `context.setOffline(true)` still lets the worker answer a reload. Record the outcome in research.md R2; if either fails, stop and ask the owner (Serwist needs approval)
- [X] T002 Add `scripts/build-sw.mjs` that writes `public/sw.js` from `scripts/sw.template.js` with `const BUILD = "<git short SHA or timestamp>"`; make `pnpm build` run it before `next build`; add `public/sw.js` to `.gitignore`; serve `/sw.js` with `Cache-Control: no-cache, no-store, must-revalidate` and `Content-Type: application/javascript; charset=utf-8` through `headers()` in next.config.ts (research R1)
- [X] T003 Add a second Playwright project in playwright.config.ts named `offline` that serves `next build` + `next start` on port 3101 (own dist dir, same e2e database setup) and runs only `e2e/offline.spec.ts`; the existing project ignores that file

**Checkpoint**: spike passed and recorded; `pnpm build` writes `public/sw.js`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The route move, the snapshot and the client stores every story uses

- [X] T004 Add `placeHref(id)` to lib/places.ts returning `/place?id=<id>`
- [X] T005 Move the detail view: create `app/(app)/place/page.tsx` from `app/(app)/places/[id]/page.tsx`, reading `id` with `useSearchParams` inside a `Suspense` boundary (or from `window.location.search` in an effect) so the page prerenders; replace `app/(app)/places/[id]/page.tsx` with a client page that calls `router.replace(placeHref(id))`; do not add a `next.config` redirect (it would catch `/places/new`)
- [X] T006 [P] Replace every `/places/${…}` detail link and redirect with `placeHref`: `app/(app)/missed/page.tsx`, `app/(app)/pick/page.tsx`, `app/(app)/places/[id]/edit/page.tsx`, `app/(app)/places/new/page.tsx`, `components/picker/suggestion-card.tsx`, `components/places/maps-match-warning.tsx`, `components/places/place-card.tsx`, `components/places/place-form.tsx`, `components/history/history-entry.tsx`; leave `/places/${id}/edit` links as they are
- [X] T007 Implement `Snapshot(ctx, client, partner, sessionExpiresAt, now)` (built as `TakeSnapshot(ctx, client, session, todayPick, now)`) in internal/places/snapshot.go per research R3: non-removed places (blacklisted included) with the list's edges and order, `lastPick` filled from the latest pick per place with its partner, every tag, today's pick through the same rule as `picker.Today` (pass it in from the handler to avoid an import cycle), `savedAt = now`
- [X] T008 Integration-test T007 in internal/places/snapshot_test.go: a blacklisted place is in with its blacklist record, a removed place is out, a place picked twice has `lastPick` of the later pick with that partner, a never-picked place has `lastPick` null
- [X] T009 Make `authed` pass the session's `ExpiresAt` to handlers that need it (built as `httpx.RequireSession`); add `sessionExpiresAt` to `GET /api/auth/me` in internal/api/auth.go; add internal/api/offline.go with `GET /api/offline/snapshot` and register it in internal/api/router.go (contracts/api.md)
- [X] T010 [P] Create lib/snapshot.ts: `readSnapshot()` (parses `wuw.snapshot`, removes it and returns null when `sessionExpiresAt` has passed or JSON is bad), `saveSnapshot(data)` (ignores quota errors), `clearSnapshot()`, `refreshSnapshot()` (fetches `/api/offline/snapshot`, at most once a minute unless forced), and the `wuw.signout-pending` flag helpers (data-model.md)
- [X] T011 [P] Create lib/connectivity.ts (the reconnect actions are registered in components/providers.tsx, which also sends a pending sign-out on start): an external store with `offline: boolean`; `markNetworkFailure()`; browser `offline`/`online` listeners; while offline, ping `GET /api/health` every 5 s and on `online`; on the first success set `offline = false`, send a pending sign-out if flagged, invalidate active queries and force `refreshSnapshot()`; export `useOnline()` and `useCanWrite()` returning `{ disabled, reason: "Cần có mạng để lưu thay đổi" }` (research R5, R7)
- [X] T012 In lib/api.ts, give GET requests a 5 s `AbortSignal.timeout` and call `markNetworkFailure()` on a network error or timeout; leave writes without a timeout (research R5)

**Checkpoint**: `pnpm go:test` green; `/place?id=` works online; the snapshot endpoint answers

---

## Phase 3: User Story 1 - Open the list with no signal (Priority: P1) 🎯 MVP

**Goal**: From the home screen with no connection, the list, every detail view and today's pick
show from the last online load

**Independent Test**: 20 places loaded once online, airplane mode, reopen: list and every detail
view shown

- [X] T013 [US1] Write `scripts/sw.template.js` per research R1 and contracts/api.md: on `install`, fetch each shell route and the `/_next/static/` files its HTML references into `wuw-shell-${BUILD}` / `wuw-static-${BUILD}`, then `skipWaiting`; on `activate`, delete other `wuw-*` caches and `clients.claim()`; on `fetch`, shell navigations by path without query from the cache with background refresh, other navigations network then cached `/`, `/_next/static/**` cache first, everything else untouched
- [X] T014 [US1] Register the worker from a client component in app/layout.tsx only when `process.env.NODE_ENV === "production"`
- [X] T015 [US1] Create lib/offline-data.ts with `usePlaces(filters)`, `usePlace(id)` and `useTodayPick()`: return the server query's data when present, otherwise data from `readSnapshot()` (list through `filterSnapshot`, a stub returning every non-blacklisted place until T029), plus `{ source: "server" | "stored" | "none", savedAt }`; `useTodayPick` drops a stored pick whose `UTC+7` date is not today
- [X] T016 [US1] Use `usePlaces` in app/(app)/page.tsx and call `refreshSnapshot()` after a successful online list load; show "Chưa có dữ liệu trên máy này, mở lại khi có mạng nhé" when `source = "none"` and offline (FR-004)
- [X] T017 [US1] Use `usePlace` in app/(app)/place/page.tsx; show "Quán này không còn trong danh sách" when a refresh no longer finds the place (FR-009)
- [X] T018 [US1] Use `useTodayPick` for the today's pick banner in app/(app)/pick/page.tsx; offline, show "Cần có mạng để chọn quán" instead of suggesting, keep a suggestion already on screen read-only (FR-014, FR-015)

**Checkpoint**: quickstart scenarios 1–3 and 11 pass on a production build

---

## Phase 4: User Story 5 - Our list stays private on the device (Priority: P1)

**Goal**: Sign-out and expiry remove the stored list, even offline, and nothing shows without a
valid sign-in

**Independent Test**: sign in, load, sign out, go offline, reopen: only the sign-in screen

- [X] T019 [US5] Update components/auth-gate.tsx per research R8: with `wuw.signout-pending` set, go to `/signin` without calling `/me`; on `/me` success render as today; on `401` clear the snapshot and go to `/signin`; on a network error render children only when `readSnapshot()` returns an unexpired snapshot, using its `partner` in the header; otherwise the existing error state
- [X] T020 [US5] Sign out in components/auth-gate.tsx: try `POST /api/auth/signout`; on success clear the flag; on a network error set `wuw.signout-pending`; in both cases `clearSnapshot()`, `queryClient.clear()` and go to `/signin` (FR-016)
- [X] T021 [US5] In app/signin/page.tsx: never read the snapshot; offline, show "Cần có mạng để đăng nhập" and disable the button (FR-019); before signing in, send a pending sign-out if flagged

**Checkpoint**: quickstart scenarios 9 and 10 pass

---

## Phase 5: User Story 2 - Know that what we see may be old (Priority: P1)

**Goal**: An offline marker with the update time, and every change disabled with a reason

**Independent Test**: offline, the marker shows the last update time; add, status and lock-in are
refused with a message

- [X] T022 [US2] Create components/offline-banner.tsx: "Đang offline · Cập nhật lúc HH:mm" (with the date when not today) while offline or while any screen shows stored data, "Đang cập nhật…" while a refresh runs over stored data; render it in components/auth-gate.tsx under the header (FR-005)
- [X] T023 [US2] Apply `useCanWrite` to the write controls in components/places/place-actions.tsx (status, blacklist, restore, remove) and components/places/maps-match-warning.tsx (restore), showing the reason next to the disabled control
- [X] T024 [US2] Apply `useCanWrite` in app/(app)/pick/page.tsx (skip, undo, lock-in, "Đã ăn rồi"), app/(app)/missed/page.tsx ("Chốt quán này") and components/history/history-entry.tsx (delete)
- [X] T025 [US2] (as built: the add and edit forms stay open offline with "Lưu" disabled and the reason shown, so typed content is never lost; the other screens show "Cần có mạng") Offline, show "Cần có mạng" instead of the screen in app/(app)/places/new/page.tsx, app/(app)/places/[id]/edit/page.tsx, app/(app)/removed/page.tsx, app/(app)/tags/page.tsx, app/(app)/missed/page.tsx and app/(app)/history/page.tsx; a form already open keeps its values when a save fails (FR-010, FR-012)

**Checkpoint**: quickstart scenarios 4 and 5 pass

---

## Phase 6: User Story 3 - Weak signal does not mean waiting (Priority: P2)

**Goal**: Stored data at once, fresh data when it comes, offline after 5 s, back by itself

**Independent Test**: slow connection: stored list within 1 s, replaced by fresh data; offline then
online: marker gone within 5 s without touching anything

- [X] T026 [US3] In lib/offline-data.ts, show stored data while the server query is pending, not only after it fails, and switch to the server data when it arrives without resetting filters, search text or the open screen (FR-006, FR-009)
- [ ] T027 [US3] Check that the reconnect path of T011 refetches the list, the open place and today's pick, and that repeated on/off flips do not duplicate or flicker (edge case); fix what the manual check finds

**Checkpoint**: quickstart scenarios 6 and 7 pass

---

## Phase 7: User Story 4 - Browse and filter offline (Priority: P2)

**Goal**: Filters and search work on the stored list with feature 001's rules

**Independent Test**: 30 stored places, each filter and a search offline give the online results

- [X] T028 [P] [US4] Create lib/offline-filter.ts: `fold(s)` mirroring `internal/textkey.Fold` (NFD, drop marks, `đ`/`Đ` → `d`, lower case, collapse spaces) and `filterSnapshot(places, filters)` per research R6 (statuses, blacklisted hidden unless shown or selected, every selected tag by folded name, area by folded key, search in folded name or dishes, newest first)
- [X] T029 [US4] Replace the stub of T015 with `filterSnapshot`; offline, the list's "no match" state offers to clear the filters as online

**Checkpoint**: quickstart scenario 8 passes

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T030 Write e2e/offline.spec.ts for the `offline` project (research R9): (1) load online, `setOffline(true)`, reload: list with the marker, a detail view opens, "Thêm quán" and status controls disabled with the message; (2) seed places with tags, areas and diacritics, record online results of several filter and search combinations, go offline, reload, expect the same results; (3) sign out offline, reload: sign-in screen and no place name; go online, open `/`: still the sign-in screen
- [X] T031 Run `pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` (at most 3 dynamic functions; `public/sw.js` generated) and `pnpm test:e2e` (both projects)
- [ ] T032 Run quickstart.md on a production build locally, then the phone scenarios after deploy, including #12 (a new deploy installs a new worker)
- [X] T033 [P] Update README.md: offline viewing in the intro, the service worker build step, `/place?id=` for details, the `offline` e2e project, and 007 in the specs line

---

## Dependencies & Execution Order

- **Phase 1** first: T001 decides whether the rest goes ahead as planned.
- **Phase 2** blocks all stories. T004 before T005 and T006; T007 before T008 and T009; T010 and
  T011 before T012.
- **US1** needs Phase 2; T013 before T014. **US5** needs T010, T011 and US1's T015.
- **US2** needs T011. **US3** builds on T015 and T011. **US4** needs T015.
- **Polish** after the stories; T030 needs T003.

## Parallel Example: Foundational

```bash
Task: "Create lib/snapshot.ts"
Task: "Create lib/connectivity.ts"
Task: "Replace detail links with placeHref"
```

## Implementation Strategy

### MVP First

1. Phase 1 spike and setup, Phase 2 foundation
2. US1 and US5 together: offline viewing never ships without the privacy rules
3. US2: marker and disabled writes
4. Stop and run quickstart 1–5, 9–11 on a production build

### Incremental Delivery

1. US1 + US5 + US2 → deploy
2. US3 → deploy
3. US4 → deploy, then feature 006 can start on top of the worker

## Notes

- [P] tasks touch different files and do not depend on unfinished tasks
- No migration: `go run ./cmd/migrate diff` must produce nothing
- The worker registers only in production builds; check offline behaviour with `pnpm build` and
  `pnpm exec next start`, never `pnpm dev`
- Commit only when the owner asks; run tests before every push and pull request
