# Implementation Plan: Unsaved Text Is Not Lost

**Branch**: `031-unsaved-text` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

Written after the implementation, which is in review as #21. The files named below are there, not on `main` yet.

## Summary

`lib/draft.ts` keeps a draft per form in `localStorage` on every change. `components/places/leave-guard.tsx` catches taps that lead away and
asks, and offers the way back when the form was taken away without a tap. `components/places/place-form.tsx` puts a draft back on opening.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: `localStorage`, `wuw.draft.<place id or new>`

**External services**: none

**Testing**: e2e in `e2e/unsaved.spec.ts` for the three stories; the changed way out of a form in `e2e/offline.spec.ts` (constitution V)

**Constraints**: works without a connection; a swipe cannot be stopped

**Scale/Scope**: one form, adding and editing

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | The other one's newer changes stay. | Pass |
| II. Simple First | Browser storage only. | Pass |
| III. Go Behind Thin Routes | No API change. | Pass |
| IV. Zero Cost | Nothing new. | Pass |
| V. Meaningful Tests Only | The three stories as e2e. | Pass |
| VI. Private by Default | On the phone only, removed on signing out, read only inside signed-in pages. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
lib/draft.ts                      # read, save, drop, merge
components/places/leave-guard.tsx # question and way back
components/places/place-form.tsx
components/auth-gate.tsx          # signing out: asks, then drops all
messages/{vi,en}.tsx
e2e/{unsaved,offline}.spec.ts
```

## Risks

| Risk | Mitigation |
|---|---|
| A new button that leaves the page is forgotten and does not ask | The draft is kept anyway, and the way back is offered |
| A swipe on a real iPhone behaves differently | T008 in [tasks.md](./tasks.md) |

## Complexity Tracking

No violations against constitution v1.2.0. The order of the workflow was not kept: the code was written before the spec and the plan.
