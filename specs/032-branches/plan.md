# Implementation Plan: Branches of a Place

**Branch**: `032-branches` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

## Summary

The first address stays on `places`; further ones are rows in a new table `branches`. `places.Spots()` in Go and `spotsOf()` in TypeScript return all of
them, and everything that asks where a place is goes through these.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: new table `branches`; no change to existing rows

**External services**: none new; a branch's link is read by the lookup of feature 003, within its quota

**Testing**: Go tests on Postgres; e2e in `e2e/branches.spec.ts` (constitution V)

**Constraints**: $0/month; works offline for reading

**Scale/Scope**: 2 users, a few hundred places, a few branches each

Design decisions: [research.md](./research.md).

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Either partner edits branches; ratings stay per partner and place. | Pass |
| II. Simple First | One table, no job. | Pass |
| III. Go Behind Thin Routes | No new route; versioned migration. | Pass |
| IV. Zero Cost | Nothing new. | Pass |
| V. Meaningful Tests Only | Rules on Postgres, the flow as e2e. | Pass |
| VI. Private by Default | Same endpoints, session required. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
ent/schema/branch.go, ent/migrate/migrations/*_add_branches.*
internal/places/branches.go          # validation, saving, Spots
internal/places/{places,mutations,list,areas,mapsid}.go
internal/today/close_by.go           # closest branch
lib/branches.ts                      # spotsOf, labels, drafts
lib/{draft,map,nearby,offline-filter}.ts
components/places/branch-fields.tsx  # the form
components/places/maps-link.tsx      # "Mở Google Maps" and the list of branches
e2e/branches.spec.ts
```

## Complexity Tracking

No violations against constitution v1.2.0. The owner reviews spec, plan and code together in one pull request.
