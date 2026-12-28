# Implementation Plan: The Save Button Stays on the Screen

**Branch**: `028-save-bar` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

Written after the implementation (#17, #19).

## Summary

`components/save-bar.tsx` is a sticky bar at the end of the form. While the visible part of the screen is shorter than the window, it is moved up
by the part the keyboard covers.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: none

**External services**: none

**Testing**: e2e in `e2e/save-bar.spec.ts` with a simulated keyboard (constitution V); a real one by hand

**Target Platform**: iPhone Safari and installed app, Android Chrome, computers

**Scale/Scope**: one component in one form

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Not touched. | Pass |
| II. Simple First | One component on browser features. | Pass |
| III. Go Behind Thin Routes | No API change. | Pass |
| IV. Zero Cost | Nothing new. | Pass |
| V. Meaningful Tests Only | Position and saving as e2e. | Pass |
| VI. Private by Default | Not touched. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
components/save-bar.tsx
components/places/place-form.tsx
e2e/save-bar.spec.ts
```

## Risks

| Risk | Mitigation |
|---|---|
| A real iPhone keyboard reports other sizes than the simulated one | The bar is only moved while the screen is at least 100 px shorter; otherwise it stays at the bottom |

## Complexity Tracking

No violations against constitution v1.2.0. The order of the workflow was not kept: the owner reviewed the result, not a spec and a plan first.
