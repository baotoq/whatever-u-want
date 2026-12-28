# Implementation Plan: Two Languages

**Branch**: `021-two-languages` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

`messages/vi.tsx` and `messages/en.tsx` hold all texts; the Vietnamese one gives the type the English one must match. Components read them
with `useT()` from `lib/i18n.ts`; functions in `lib/` take them as their first argument.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: no change on the server; the choice in `localStorage`

**External services**: none

**Testing**: e2e in `e2e/language.spec.ts` and `e2e/offline.spec.ts`; `tsc` finds missing texts (constitution V)

**Constraints**: static pages, offline as before

**Scale/Scope**: all screens, two languages

Design decisions: [research.md](./research.md).

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Each phone has its own language; the data is the same. | Pass |
| II. Simple First | No new dependency, table or endpoint. | Pass |
| III. Go Behind Thin Routes | No API change. | Pass |
| IV. Zero Cost | Nothing paid. | Pass |
| V. Meaningful Tests Only | The switch as e2e in `e2e/language.spec.ts`, offline in `e2e/offline.spec.ts`. | Pass |
| VI. Private by Default | The choice stays on the phone. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
messages/{vi,en}.tsx              # all texts
lib/{messages,i18n}.ts            # types, dates, the choice
lib/calendar.ts                   # the weekly event
components/language-button.tsx
app/**, components/**, lib/**     # read their texts from messages/
e2e/{language,offline}.spec.ts
```

## Complexity Tracking

No violations against constitution v1.2.0.
