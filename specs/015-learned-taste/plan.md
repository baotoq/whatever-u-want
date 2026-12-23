# Implementation Plan: The App Learns the Couple's Taste

**Branch**: `015-learned-taste` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

## Summary

`internal/taste` works out, on every suggestion, how each tag does against the couple's average, from choices, turn-downs, ratings and
blacklistings. The picker raises or lowers unrated places by at most 1.5. The tag list shows the result and can switch a tag off.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: one column on `tags`; turn-downs are kept 180 days instead of 60

**Testing**: Go tests on Postgres; e2e for every story in `e2e/taste.spec.ts` (constitution V)

**Constraints**: $0/month; nothing stored that can be worked out; no job

**Scale/Scope**: 2 users, a few hundred places, a few dozen tags; two queries per suggestion

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Same weight for both; ratings stay per partner; either can switch a tag off. | Pass |
| II. Simple First | Part of phase 1 since amendment 1.2.0; no infrastructure. | Pass |
| III. Go Behind Thin Routes | Logic in `internal/taste`; versioned migration. | Pass |
| IV. Zero Cost | Nothing new. | Pass |
| V. Meaningful Tests Only | Rules on Postgres, e2e per story. | Pass |
| VI. Private by Default | Session required. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
ent/schema/tag.go, ent/migrate/migrations/
internal/
├── taste/taste.go                # learns per tag; lean of each place; switch
├── places/{ratings,turndowns}.go # rated or not; keep 180 days
├── picker/{choose,picker}.go     # chances
└── api/{tags,router}.go
components/tags/tag-taste.tsx, app/(app)/tags/page.tsx, lib/query-keys.ts
e2e/taste.spec.ts
```

## Complexity Tracking

No violations against constitution v1.2.0.
