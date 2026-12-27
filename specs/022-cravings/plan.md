# Implementation Plan: What Are You Craving?

**Branch**: `022-cravings` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Twelve buttons on the home screen open `/pick?craving=<id>`. `POST /api/picker/suggest` takes an optional `craving` and draws only from places
whose name, dishes or tags match its word list in `internal/tiktoklink/cravings.json`.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: no change

**External services**: none

**Testing**: word lists and the draw in Go; e2e in `e2e/craving.spec.ts` (constitution V)

**Constraints**: $0/month; no AI

**Scale/Scope**: 12 cravings, a few hundred places

Design decisions: [research.md](./research.md).

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Either partner can tap, skip and lock in as in the picker. | Pass |
| II. Simple First | No new table, endpoint or dependency. | Pass |
| III. Go Behind Thin Routes | The route validates the craving; the matching is in `internal/`. | Pass |
| IV. Zero Cost | Nothing paid, no AI. | Pass |
| V. Meaningful Tests Only | Word lists and the draw in Go tests; the main flow in `e2e/craving.spec.ts`. | Pass |
| VI. Private by Default | Same signed-in endpoint. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
internal/
├── tiktoklink/{cravings.json,craving.go}
├── picker/{picker,variety}.go    # only places that fit
└── api/picker.go
lib/cravings.ts
components/picker/craving-buttons.tsx
app/(app)/page.tsx, app/(app)/pick/page.tsx
e2e/craving.spec.ts
```

## Complexity Tracking

No violations against constitution v1.2.0.
