# Implementation Plan: The App Tidies Up by Itself

**Branch**: `014-self-tidy` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

## Summary

`internal/autofill` fills missing tags and areas from stored data, right after saving and, for places not looked at yet, before any
signed-in request. Turn-downs move into their own table, and the picker lowers the chance of places turned down on several days.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: three columns on `places`, one new table `turn_downs`

**Testing**: Go tests on Postgres; e2e for every story in `e2e/tidy.spec.ts` (constitution V)

**Constraints**: $0/month; no job or cron; no outside request

**Scale/Scope**: 2 users, a few hundred places; 50 places per request until all are done

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | A turn-down records its partner; both have the same effect; either can end it. | Pass |
| II. Simple First | Runs inside requests, like marking "Đã đi" in 011. | Pass |
| III. Go Behind Thin Routes | Logic in `internal/autofill` and `internal/places`; versioned migration. | Pass |
| IV. Zero Cost | Nothing new. | Pass |
| V. Meaningful Tests Only | Rules on Postgres, e2e per story. | Pass |
| VI. Private by Default | Session required; logs hold only counts. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
ent/schema/{place,turn_down}.go, ent/migrate/migrations/
internal/
├── autofill/autofill.go          # fills places not looked at yet
├── tiktoklink/place.go           # tags and district from a place's own text
├── places/{turndowns,mutations,position,places}.go
├── picker/{choose,picker}.go     # chances, passes of a round
├── today/today.go                # "Đổi", "Xem lại từ đầu"
└── api/{places,picker,positions,quickadd,router}.go
components/places/self-tidy.tsx, app/(app)/{place,pick}/page.tsx, lib/places.ts
e2e/tidy.spec.ts, e2e/shifttime/main.go
```

## Complexity Tracking

No violations against constitution v1.1.0.
