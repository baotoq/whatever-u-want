# Implementation Plan: A Backup Place Near the Date

**Branch**: `017-backup-place` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

## Summary

On a day with a meal, `GET /api/today` also names up to two saved places close to it, by distance and otherwise by area. One tap adds a lock-in
for one of them, which makes it the day's meal. Lock-ins that were replaced no longer count as "recently eaten".

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: no change

**External services**: none

**Testing**: Go tests on Postgres; e2e in `e2e/backup.spec.ts` (constitution V)

**Constraints**: $0/month; no permission, no opening hours

**Scale/Scope**: 2 users, a few hundred places

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Same backups for both; either switches, who did it is shown; one partner's "Dở" is enough to leave a place out. | Pass |
| II. Simple First | Worked out on read; no table, no job. | Pass |
| III. Go Behind Thin Routes | One more handler; the rules are in `internal/today`. | Pass |
| IV. Zero Cost | Nothing new. | Pass |
| V. Meaningful Tests Only | The rules on Postgres, the main flow on two phones as e2e. | Pass |
| VI. Private by Default | Session required; the phone's location is not used. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
internal/
├── today/{backup,today}.go       # which places, switching
├── places/{gap,places,position,snapshot}.go    # last lock-in, distance
└── api/{today,router}.go
lib/today.ts
components/today/{backups,today-card}.tsx, use-today-action.ts
e2e/backup.spec.ts
```

## Complexity Tracking

No violations against constitution v1.2.0.
