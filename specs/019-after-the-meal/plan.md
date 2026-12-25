# Implementation Plan: Where to Go After the Meal

**Branch**: `019-after-the-meal` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

## Summary

The food words of feature 016 also tell cafés and dessert places from places to eat. The draw leaves them out while something else is left, and
`GET /api/today` names one that is close to today's meal, with the query that already finds the backups.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: no change

**External services**: none

**Testing**: Go tests on Postgres; e2e in `e2e/stop.spec.ts` (constitution V)

**Constraints**: $0/month; no permission, no extra tap

**Scale/Scope**: 2 users, a few hundred places

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | The same place for both; one partner's "Dở" is enough to leave it out. | Pass |
| II. Simple First | Worked out on read; no table, no job. | Pass |
| III. Go Behind Thin Routes | No new endpoint; rules in `internal/tiktoklink`, `internal/picker` and `internal/today`. | Pass |
| IV. Zero Cost | Nothing new. | Pass |
| V. Meaningful Tests Only | Words as a table, the draw and the choice on Postgres, the flow as e2e. | Pass |
| VI. Private by Default | Session required; the phone's location is not used. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
internal/
├── tiktoklink/food.go            # drinks and sweets only
├── picker/{picker,variety}.go    # places to eat first
└── today/{close_by,today}.go     # backups and the stop from one query (was backup.go)
lib/today.ts
components/today/{backups,stop,today-card}.tsx
e2e/stop.spec.ts
```

## Complexity Tracking

No violations against constitution v1.2.0.
