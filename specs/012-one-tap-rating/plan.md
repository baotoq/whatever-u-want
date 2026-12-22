# Implementation Plan: One-Tap Rating

**Branch**: `012-one-tap-rating` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

Each partner has one current rating per place, given with one tap on the line about yesterday or in the detail view. The picker
and the suggestion on the home screen double the chance of places both like and halve it when either dislikes one.

## Technical Context

**Stack**: unchanged (Go behind the catch-all route, ent on Postgres, Next.js, TanStack Query); no new dependency

**Storage**: one new table `ratings`

**Testing**: Go tests on Postgres; e2e for every story (constitution V)

**Constraints**: $0/month; no reminder, no dialog

**Scale/Scope**: 2 users, a few hundred places, at most 2 ratings each

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Ratings are kept per partner, never merged; both have the same effect. | Pass |
| II. Simple First | "Per-partner rating" is listed for phase 1. One table, no job. | Pass |
| III. Go Behind Thin Routes | Two handlers; logic in `internal/ratings`; versioned migration. | Pass |
| IV. Zero Cost | Nothing new. | Pass |
| V. Meaningful Tests Only | Rules on Postgres, e2e per story. | Pass |
| VI. Private by Default | Session required; the partner comes from the session. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
ent/schema/{rating,place,partner,pick}.go, ent/migrate/migrations/
internal/
├── ratings/ratings.go            # new: rate, remove
├── places/{places,ratings}.go    # ratings on every place
├── picker/{choose,picker}.go     # chances
├── today/yesterday.go            # line, "Không đi", undo
└── api/{ratings,router}.go
components/ratings/{faces,use-rating}.tsx
components/{today/yesterday-line,places/place-card}.tsx, app/(app)/place/page.tsx
lib/places.ts, lib/today.ts
e2e/rating.spec.ts
```

## Complexity Tracking

No violations against constitution v1.1.0.
