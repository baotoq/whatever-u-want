# Implementation Plan: Chosen Tags Stay

**Branch**: `027-tags-stay` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

Written after the implementation (#12, #14, #16).

## Summary

`components/places/tag-picker.tsx` draws a chosen tag as text with a button for the x. Taking one off remembers it in the component and shows a
toast that puts it back.

## Technical Context

**Stack**: unchanged; no new dependency (toasts from `sonner`, as elsewhere)

**Storage**: none

**External services**: none

**Testing**: e2e in `e2e/tag-picker.spec.ts` (constitution V)

**Constraints**: works by touch, mouse and keyboard

**Scale/Scope**: one component, used by the form for adding and editing

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Not touched. | Pass |
| II. Simple First | State of one component. | Pass |
| III. Go Behind Thin Routes | No API change. | Pass |
| IV. Zero Cost | Nothing new. | Pass |
| V. Meaningful Tests Only | Both stories as e2e. | Pass |
| VI. Private by Default | Not touched. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
components/places/tag-picker.tsx
messages/{vi,en}.tsx
e2e/tag-picker.spec.ts
```

## Complexity Tracking

No violations against constitution v1.2.0. The order of the workflow was not kept: the owner reviewed the result, not a spec and a plan first.
