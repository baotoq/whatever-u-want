# Implementation Plan: Offline Viewing

**Branch**: `007-offline-view` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

The installed app opens with no connection and shows the couple's list as of the last online
load, clearly marked as offline with its age, with every change disabled. A hand-written service
worker caches only the app's static pages and build files; the data is a single snapshot from a
new `GET /api/offline/snapshot`, kept in `localStorage` and removed on sign-out or when the
session has expired. Offline, the list is filtered on the device with feature 001's rules. The
place detail view moves to the static route `/place?id=` so one cached page serves every place.
This worker is also the one feature 006 extends for `POST /share`.

## Technical Context

**Language/Version**: Go 1.27.5 toolchain (`go.mod` minimum 1.25); TypeScript 5.9 on Node 26.15.1

**Primary Dependencies**: unchanged (Next.js 16.5.3, React 19.3, TanStack Query 5.108, shadcn/ui,
ent 0.14.6). Service worker written by hand against the browser API. No new dependency.

**Storage**: Postgres unchanged; device: `localStorage["wuw.snapshot"]` and two Cache Storage
caches without data

**Testing**: one Go integration test for the snapshot; a new Playwright project on a production
build for the offline flows; slow-connection timings by hand (research R9)

**Target Platform**: Android Chrome and iPhone Safari, installed and in the browser (FR-020);
Vercel Hobby, region sin1

**Project Type**: Web application (single Next.js project with Go route handlers)

**Performance Goals**: stored list within 1 s offline or on a slow connection (SC-001, SC-002);
offline filtering of 500 places under 1 s (SC-007); fresh data within 5 s of the connection
returning (SC-006)

**Constraints**: $0/month; no queueing of changes; nothing readable without a valid sign-in; at
most 12 Vercel functions

**Scale/Scope**: 2 users, up to ~500 places; 1 endpoint, 1 service worker, 1 route move, offline
states on every screen that writes

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Offline is read only, so no partner can make a change the other cannot see; nothing is decided offline. | Pass |
| II. Simple First | No queue, no sync, no new service; a hand-written worker and one snapshot instead of a persistence library. The spec revises feature 001's "offline out of scope" for viewing only. | Pass |
| III. Go Behind Thin Routes | One read route in `internal/api` calling `internal/places`; `/me` gains a field. No migration. | Pass |
| IV. Zero Cost | Browser storage only; function count unchanged or lower. | Pass |
| V. Meaningful Tests Only | One integration test for the snapshot's content; e2e for the worker, privacy and the offline filter, which unit tests cannot reach. AAA comments. | Pass |
| VI. Private by Default | The worker caches no data; the snapshot is read only inside the signed-in layout, removed on sign-out and on an expired session even offline; `/signin` never reads it. | Pass |

**Post-design re-check (after Phase 1)**: pass. The route move changes URLs but no data.

## Project Structure

### Documentation (this feature)

```text
specs/007-offline-view/
├── plan.md              # This file
├── research.md          # R1–R9
├── data-model.md        # Snapshot, device stores, connectivity
├── quickstart.md        # Production-build and phone checks
├── contracts/
│   └── api.md           # Snapshot endpoint, /me field, worker, route move
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit-tasks, not created here)
```

### Source Code (repository root)

```text
internal/
├── places/snapshot.go            # new: Snapshot (R3)
├── places/snapshot_test.go       # new: integration
└── api/
    ├── router.go                 # + GET /api/offline/snapshot
    ├── offline.go                # new handler
    └── auth.go                   # /me + sessionExpiresAt

scripts/build-sw.mjs              # new: writes public/sw.js with the build ID (R1)
public/sw.js                      # generated service worker, not committed (R1)
next.config.ts                    # headers for /sw.js
package.json                      # build runs scripts/build-sw.mjs first

app/
├── layout.tsx                    # + worker registration (production only)
├── signin/page.tsx               # offline message (FR-019)
└── (app)/
    ├── place/page.tsx            # new static detail view (R2), moved from places/[id]
    ├── places/[id]/page.tsx      # client page replacing the URL with /place?id=
    ├── page.tsx, pick/page.tsx   # snapshot fallback, offline states
    └── …                         # "Cần có mạng" on online-only screens

components/
├── auth-gate.tsx                 # offline sign-in rules (R8)
├── offline-banner.tsx            # "Đang offline · Cập nhật lúc …"
└── places/*, picker/*, history/* # useCanWrite on every write control (R7)

lib/
├── connectivity.ts               # offline store, ping, read timeout (R5)
├── snapshot.ts                   # load, save, expire, clear (R4, R8)
├── offline-filter.ts             # feature 001 rules on the snapshot (R6)
├── offline-data.ts               # usePlaces, usePlace, useTodayPick (R5)
└── places.ts                     # placeHref(id)

playwright.config.ts              # + production-build project on port 3101
e2e/offline.spec.ts               # new (R9)
```

**Structure Decision**: same single Next.js project. Offline logic lives in `lib/` hooks so
screens change little: they swap direct queries for the `usePlaces`/`usePlace` hooks and wrap
write controls with `useCanWrite`.

## Delivery Order

1. Spike, before anything else: in a production build, register a minimal worker that caches the
   shell, go offline, and confirm (a) a `Link` to a static route falls back to a full page load
   answered from the cache (research R2), and (b) Playwright's `context.setOffline(true)` still
   lets the worker answer a reload, which the e2e plan needs. If either fails, stop and revisit
   R1/R2 (for example Serwist, with the owner's approval).
2. Foundation: route move to `/place?id=` with `placeHref`; snapshot endpoint with its test; `/me`
   field; `lib/snapshot.ts`, `lib/connectivity.ts`, `lib/offline-data.ts`.
3. US1 + US5 (P1): worker with both caches; list, detail and today's pick from the snapshot;
   `AuthGate` and sign-out privacy rules; "no data yet" message; e2e cases 1 and 3.
4. US2 (P1): offline banner; `useCanWrite` on every write control; online-only screens say so.
5. US3 (P2): stored data first then fresh, 5-second timeout, auto-refresh on reconnect.
6. US4 (P2): offline filter; e2e case 2.
7. Quickstart on a phone after deploy.

## Risks

| Risk | Mitigation |
|---|---|
| In-app navigation offline does not fall back to a full page load as expected | Delivery step 1 checks it first; fallback: Serwist with the owner's approval |
| A worker with the same bytes on every deploy is never replaced, so its install-time cache and cleanup never run again and old chunks pile up | A build script stamps a build ID into `/sw.js` and the cache names, so each deploy installs a new worker that deletes older caches (research R1); `/sw.js` never cached; quickstart #12 |
| Signing out offline cannot delete the HTTP-only session cookie, so the device would be signed in again once online | `wuw.signout-pending` flag; the device counts as signed out until the server confirms the sign-out (research R8); e2e case 3 |
| A snapshot from yesterday shows yesterday's pick as today's | Show `todayPick` only when its `UTC+7` date is today (research R5) |
| A cached page shows data to someone not signed in | The worker caches pages, never data; the snapshot is read only after the sign-in rules of R8 pass; e2e case 3 |
| The TypeScript folding differs from Go's `textkey.Fold` | e2e compares online and offline results on the same data (R6) |
| `localStorage` full or blocked | Writing fails quietly; offline then shows the "no data yet" message (spec edge case) |
| The route move breaks links from features 004 and 005 and the e2e tests | `placeHref` everywhere; `/places/{id}` redirects; the existing e2e suite reruns |
| Feature 006 needs this worker | `public/sw.js` keeps one `fetch` listener with clear branches, so 006 adds a `POST /share` branch |

## Complexity Tracking

No violations against constitution v1.0.1.
