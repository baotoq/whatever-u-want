# Implementation Plan: Meal History

**Branch**: `005-meal-history` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

A "Lịch sử ăn uống" screen: every lock-in, newest first, grouped by Vietnam day with the day's
pick marked, including lock-ins of places later blacklisted or removed; a monthly summary on top
(totals, top places, areas and tags, per-partner counts) with month controls; and deleting a
wrong lock-in. All of it is read from the existing `picks` table with its places: no new table or
migration. A new feature package `internal/history`, three endpoints on the catch-all route, one
new page and two entry links.

## Technical Context

**Language/Version**: Go 1.27.5 toolchain (`go.mod` minimum 1.25); TypeScript 5.9 on Node 26.15.1

**Primary Dependencies**: unchanged (Next.js 16.5.3 with Go route handlers, React 19.3, shadcn/ui,
TanStack Query 5.108 including `useInfiniteQuery`, ent 0.14.6, pgx 5.13). No new dependency.

**Storage**: Postgres 18; no schema change. Reads `picks`, `places`, `partners`, tags; deletes
`picks` rows.

**Testing**: `go test` unit test for the summary ranking; integration tests on the compose
Postgres for paging, the day's pick, month bounds and deletion; one Playwright flow (research R8)

**Target Platform**: Vercel Hobby, region sin1 (still 3 functions); mobile Safari and Chrome PWA

**Project Type**: Web application (single Next.js project with Go route handlers)

**Performance Goals**: first page in under 2 s with 1,000 picks (SC-001): keyset page of 31 rows
on the `picked_at` index, one summary query over one month

**Constraints**: $0/month; CGO disabled; no background job; at most 12 Vercel functions; fixed
`UTC+7` zone (`places.Vietnam`), no tzdata

**Scale/Scope**: 2 users, a few picks per day (about 1,000 after a year); 1 new screen, 2 entry
links

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Both see the same history and summary; each entry shows who locked it in; the per-partner split has no winner or blame wording; either partner can delete any lock-in. Blacklisted places stay in the history with their marker, so rejections remain visible. Deletions keep no record by the spec's choice; lock-ins are not ratings, vetoes or comments (research R6). | Pass |
| II. Simple First | Extends the phase 1 picker data. No table, cache or job; aggregates in Go per request. New code in `internal/history`. | Pass |
| III. Go Behind Thin Routes | Three routes in `internal/api` behind the existing catch-all; handlers parse, call `internal/history`, encode. No migration needed. | Pass |
| IV. Zero Cost | No service, no paid API, function count unchanged. | Pass |
| V. Meaningful Tests Only | Unit test for the ranking rules; integration tests for paging, day boundaries and deletion; one e2e flow. No tests for reused endpoints. AAA comments. | Pass |
| VI. Private by Default | All endpoints require a session; `before` and `month` validated at the route; logs carry IDs only. | Pass |

**Post-design re-check (after Phase 1)**: pass. No change to existing response shapes; deletion
works through the existing derived reads.

## Project Structure

### Documentation (this feature)

```text
specs/005-meal-history/
├── plan.md              # This file
├── research.md          # R1–R8
├── data-model.md        # Derived entries and summary
├── quickstart.md        # Validation guide
├── contracts/
│   └── api.md           # GET /api/picks, GET /api/picks/summary, DELETE /api/picks/{id}
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit-tasks, not created here)
```

### Source Code (repository root)

```text
internal/
├── history/                      # new
│   ├── timeline.go               # Timeline, cursor, Vietnam day per entry (R2, R3, R4)
│   ├── summary.go                # Summary query + pure summarize (R5)
│   ├── summary_test.go           # unit
│   ├── delete.go                 # Delete (R6)
│   └── history_test.go           # integration
└── api/
    ├── router.go                 # + 3 routes
    └── history.go                # handlers, month and cursor parsing

app/(app)/
├── history/page.tsx              # new screen
├── page.tsx                      # + "Lịch sử" link
└── pick/page.tsx                 # + "Lịch sử" button

components/history/               # summary card, day group, entry, delete dialog
lib/
├── history.ts                    # types, grouping by server `day`, "Chốt cuối" rule
└── query-keys.ts                 # + history and summary keys

e2e/history.spec.ts               # lock in, see it, delete it
```

**Structure Decision**: same single Next.js project. History is its own feature package reading
the shared tables; no existing package changes.

## Delivery Order

1. Foundation: `internal/history` package skeleton, client types, query keys.
2. US1 + US2 (both P1): `Timeline` with its integration tests, `GET /api/picks`, the page with
   day groups, markers and paging, entry links.
3. US3 (P2): `summarize` with its unit test, `Summary` with the month-bound integration test,
   `GET /api/picks/summary`, summary card with month controls.
4. US4 (P3): `Delete` with its integration test, `DELETE /api/picks/{id}`, confirmation dialog and
   cache invalidation.
5. e2e test, quickstart run, deploy check on a phone.

## Risks

| Risk | Mitigation |
|---|---|
| A day split across pages shows "Chốt cuối" twice or not at all | Client marks over all loaded pages, which arrive newest first (R3); quickstart scenario 10b |
| Entries repeat or go missing while the other partner locks in or deletes during scrolling | Keyset cursor carries time and ID (R2); test two pages for no gap or repeat |
| Month boundaries computed in UTC instead of `UTC+7` | Bounds built from `places.Vietnam`; integration test at 23:30 and 00:30 around a month edge |
| Deleting by mistake, with no undo | Confirmation dialog states it cannot be undone (FR-015); deletion is one row and touches nothing else |
| `GET /api/picks/summary` shadowed by a later `/api/picks/{id}` GET route | No `GET /api/picks/{id}` exists; only `DELETE` uses `{id}`; literal paths win in `http.ServeMux` anyway |

## Complexity Tracking

No violations against constitution v1.0.1.
