# Implementation Plan: One Look for the Whole App

**Branch**: `025-luma-look` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

Written after the implementation (#1, #3, #12, #15).

## Summary

`components.json` uses the shadcn/ui style `radix-luma`; `components/ui` comes from its registry. Cards and notices of the app follow its card
shape. A `Chip` is added for tags and filters, and one rule in `app/globals.css` brings back the hand on buttons.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: no change

**External services**: none at run time; the component files were copied from the shadcn/ui registry

**Testing**: the existing e2e suite, which finds things by role and name and so shows that nothing changed in behaviour; the hand and the focus
in `e2e/tag-picker.spec.ts` (constitution V)

**Constraints**: $0/month; usable from 320 px

**Scale/Scope**: all pages, about 15 components in `components/ui`

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Not touched. | Pass |
| II. Simple First | The same library in another style. | Pass |
| III. Go Behind Thin Routes | No API change. | Pass |
| IV. Zero Cost | Free and open source. | Pass |
| V. Meaningful Tests Only | Behaviour stays covered by the suite; looks are checked by eye. | Pass |
| VI. Private by Default | Not touched. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
components.json                   # style radix-luma
app/globals.css                   # neutral colours, the hand on buttons
components/ui/*.tsx               # from the registry; button, dialog, sheet and select adapted
components/ui/chip.tsx            # the app's own: tags and filters
app/(app)/**, components/**       # cards and notices in Luma's card shape
```

## Complexity Tracking

No violations against constitution v1.2.0. The order of the workflow was not kept: the owner reviewed the result, not a spec and a plan first.
