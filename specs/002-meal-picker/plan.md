# Implementation Plan: "Hôm nay ăn gì?" Picker

**Branch**: `002-meal-picker` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

A picker that suggests one random place from the shared list, never a blacklisted or removed
one, narrowed by the same filters as the list. Either partner can skip (recorded with who
skipped), undo, start over, blacklist or lock in the suggestion; lock-ins are stored, shown to
both partners as today's pick, and make a place half as likely to come up for 7 days. The server
builds the eligible pool and makes the weighted choice in a new `internal/picker` package; the
round and its skips live in the browser's `localStorage`. One new table (`picks`), three new
endpoints on the existing catch-all route, one new page.

## Technical Context

**Language/Version**: Go 1.27.5 toolchain (`go.mod` minimum 1.25); TypeScript 5.9 on Node 26.15.1

**Primary Dependencies**: unchanged from feature 001 (Next.js 16.5.3 with `experimental.goRoutes`,
React 19.3, shadcn/ui, TanStack Query 5.108, ent 0.14.6, pgx 5.13, golang-migrate 4.20.1).
`math/rand/v2` from the standard library for the choice. No new dependency.

**Storage**: Postgres 18; new table `picks` through an ent schema and a committed migration

**Testing**: `go test` unit tests for the weighted choice; integration tests on the compose
Postgres for the pool, lock-in and today's pick; one Playwright test for the picker flow

**Target Platform**: Vercel Hobby (still 3 functions: the catch-all Go route and the 2 dynamic
pages); mobile Safari and Chrome PWA

**Project Type**: Web application (single Next.js project with Go route handlers)

**Performance Goals**: suggestion visible in < 3 s from opening the app (SC-001); one suggest
request reads only place IDs and the last 7 days of picks, then one place with its edges

**Constraints**: $0/month; CGO disabled; no background jobs; at most 12 Vercel functions; no
tzdata dependency (fixed `UTC+7` zone)

**Scale/Scope**: 2 users, up to ~500 places, a few picks per day; 1 new screen plus a button on
the list and a line on the detail view

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Either partner can skip, undo, blacklist or lock in; every skip and lock-in records the partner. Equal veto, not propose-and-accept. Skips are not rejections and stay on the device; lasting rejection is still the shared blacklist, which the picker never suggests. Shared swipe voting stays in phase 2. | Pass |
| II. Simple First | Phase 1 item "Hôm nay ăn gì? picker". One table, no job, no cache, no queue. Rounds in `localStorage` instead of a table. New code in `internal/picker`. | Pass |
| III. Go Behind Thin Routes | New endpoints registered in `internal/api` behind the existing catch-all `route.go`; handlers decode, call `internal/picker`, encode. ent schema plus versioned migration. No globals besides the existing lazy client. | Pass |
| IV. Zero Cost | No new service or paid API; function count unchanged. | Pass |
| V. Meaningful Tests Only | Unit tests for the weighted choice (named in Principle V); integration tests for pool eligibility, lock-in rules and the day boundary; one e2e flow. No tests for the reused status and blacklist endpoints. AAA comments. | Pass |
| VI. Private by Default | All new endpoints require a session; strict JSON with body limit; `exclude` capped at 500 UUIDs; logs carry IDs only. | Pass |

**Post-design re-check (after Phase 1)**: pass. The design adds no infrastructure, keeps the
place rules in `internal/places` (shared predicates, research R5) and changes the 001 place
object only additively (`lastPick`).

## Project Structure

### Documentation (this feature)

```text
specs/002-meal-picker/
├── plan.md              # This file
├── research.md          # Phase 0 decisions
├── data-model.md        # Pick table, eligible pool, device round
├── quickstart.md        # Validation guide
├── contracts/
│   └── api.md           # New endpoints and the lastPick field
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit-tasks, not created here)
```

### Source Code (repository root)

```text
ent/schema/
├── pick.go                       # new: place, partner, picked_at
├── place.go                      # + edge picks
└── partner.go                    # + edge picks
ent/migrate/migrations/           # + generated picks migration

internal/
├── places/
│   ├── list.go                   # extract filterPredicates; + EligibleIDs
│   └── places.go                 # + lastPick on the place object
├── picker/                       # new
│   ├── choose.go                 # weighted choice, pure (R2)
│   ├── choose_test.go
│   ├── picker.go                 # Suggest, Lock, Today, day boundary (R6)
│   └── picker_test.go            # integration
└── api/
    ├── router.go                 # + 3 routes
    └── picker.go                 # handlers

app/(app)/
├── page.tsx                      # + "Hôm nay ăn gì?" button
├── pick/page.tsx                 # new picker screen
└── places/[id]/page.tsx          # + "chọn lần cuối" line

components/picker/                # suggestion card, skip list, filter sheet wrapper
components/places/filters.tsx     # split out the filter sheet for reuse without search

lib/
├── picker-round.ts               # localStorage round + filters (R3)
├── places.ts                     # + Pick type, lastPick
└── query-keys.ts                 # + picks keys

e2e/picker.spec.ts                # pick, skip, undo, lock in
```

**Structure Decision**: same single Next.js project as feature 001. The picker's rules live in a
new feature package `internal/picker`, which depends on `internal/places` for eligibility and
place loading; `internal/places` does not depend on the picker except for reading `lastPick`
through the ent edge.

## Delivery Order

1. Foundation: `picks` ent schema, generated client and migration; `filterPredicates` extracted
   from `places.List` with the list tests still green; `lastPick` on the place object.
2. US1 + US2 together (both P1): `choose.go` with unit tests, `Suggest` with integration tests,
   `POST /api/picker/suggest`, picker page with skip, undo and new round, list button.
3. US3: filter sheet reuse, filters in `localStorage`, round reset on filter change.
4. US4: `Lock` and `Today` with integration tests, `POST /api/picks`, `GET /api/picks/today`,
   today's pick banner, "Đã ăn rồi", last pick on the detail view, blacklist from the picker.
5. e2e test, quickstart run, deploy check on a phone.

## Risks

| Risk | Mitigation |
|---|---|
| A statistical test of the weighting could be flaky | Seed `rand.New(rand.NewPCG(...))` so the draw sequence is fixed; assert ranges, not exact counts |
| `exclude` grows past 500 in a very long round | 500 is the whole expected list; the client starts a new round instead of sending more |
| The two phones disagree on "today" near midnight | Server decides today's pick in `UTC+7`; the device round only uses its local date to reset itself |
| Splitting the filter sheet breaks the list filters | Do it as its own step and re-run the existing e2e smoke test |

## Complexity Tracking

No violations against constitution v1.0.1.
