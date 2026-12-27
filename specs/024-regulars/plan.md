# Implementation Plan: Regulars

**Branch**: `024-regulars` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

Written after the implementation (#2, #6, #20).

## Summary

`places` has a boolean `regular` next to its status. `internal/places` keeps the two in step, so that a regular is always `been_there`. The
page of a place shows them as one switch with three steps, and the filters treat "Quán quen" as one more status.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: new column `places.regular`; one data migration

**External services**: none

**Testing**: Go tests on Postgres; e2e in `e2e/regular.spec.ts` and `e2e/offline.spec.ts` (constitution V)

**Constraints**: $0/month; works offline for reading

**Scale/Scope**: 2 users, a few hundred places

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | One mark for both; either sets or clears it. | Pass |
| II. Simple First | One column, no job. | Pass |
| III. Go Behind Thin Routes | Two routes call `places.SetRegular`; versioned migrations. | Pass |
| IV. Zero Cost | Nothing new. | Pass |
| V. Meaningful Tests Only | The rules and the filter on Postgres, the flow as e2e. | Pass |
| VI. Private by Default | Session required. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
ent/schema/place.go, ent/migrate/migrations/2026122713*, 2026122718*
internal/
├── places/mutations.go           # SetRegular, SetStatus
├── places/list.go                # the filter
├── today/last_meal.go            # "Không đi" leaves regulars alone
└── api/{places,picker,router}.go
lib/{places,filters,offline-filter}.ts
components/places/{status-badge,place-card,filter-sheet}.tsx
components/map/places-map.tsx     # the star on a pin
app/(app)/place/page.tsx          # the switch
e2e/{regular,offline}.spec.ts
```

## Complexity Tracking

No violations against constitution v1.2.0. The order of the workflow was not kept: the owner reviewed the result, not a spec and a plan first.
