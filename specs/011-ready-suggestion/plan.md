# Implementation Plan: A Place Ready When the App Opens

**Branch**: `011-ready-suggestion` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

A card at the top of the home screen shows one suggestion for the day, the same for both partners, with "Chốt" and "Đổi".
It is stored per day and chosen by the existing picker. Lock-ins of earlier days turn "Muốn thử" into "Đã đi" just before
the next request reads anything, so no scheduled job is needed; "Không đi" takes the last one back.

## Technical Context

**Language/Version**: Go 1.27.5 toolchain; TypeScript 5.9 on Node 26

**Primary Dependencies**: unchanged

**Storage**: Postgres 18; one new table, one column on `picks`

**External services**: none

**Testing**: Postgres tests for the rules; e2e for every story (constitution V)

**Target Platform**: Vercel Hobby, still 3 functions; mobile PWA

**Performance Goals**: card within 1 s after the home screen; at most one extra short query per request

**Constraints**: $0/month; no job, no notification

**Scale/Scope**: 2 users, about one lock-in a day

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Same suggestion for both; either locks in or turns down; who did it is recorded and shown. | Pass |
| II. Simple First | No job, queue or cron; marking happens on the next request. | Pass |
| III. Go Behind Thin Routes | Handlers behind the catch-all; logic in `internal/today`; versioned migration. | Pass |
| IV. Zero Cost | Nothing new to pay for. | Pass |
| V. Meaningful Tests Only | Rules tested on Postgres; e2e per story. | Pass |
| VI. Private by Default | Session for every endpoint. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
ent/schema/{daily_suggestion,pick,place}.go, ent/migrate/migrations/

internal/
├── today/                        # new
│   ├── today.go                  # read, change, restart, lock
│   ├── settle.go                 # mark "Đã đi" for past days
│   ├── yesterday.go              # yesterday's line, "Không đi", undo
│   └── *_test.go
├── picker/picker.go              # Lock split so it can run inside another transaction
└── api/{today,offline,router}.go # settle before every signed-in request

lib/{today,snapshot}.ts
components/today/{today-card,yesterday-line}.tsx
app/(app)/page.tsx
e2e/today.spec.ts, e2e/offline.spec.ts, e2e/shifttime/    # replaces e2e/ageplace
```

## Delivery Order

1. Table, column, suggestion rules (US1, US2), endpoints. 2. Marking and "Không đi" (US3). 3. Card. 4. e2e, README, checks.

## Risks

| Risk | Mitigation |
|---|---|
| The query before every request slows the app | One indexed query; the partial result is empty nearly always |
| Other e2e tests find a place name twice on the home screen | They look inside the list |
| "Không đi" by mistake | Undo, and a question first when a photo would be lost |

## Complexity Tracking

No violations against constitution v1.1.0.
