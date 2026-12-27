# Implementation Plan: Two Languages

**Branch**: `021-two-languages` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

`messages/vi.tsx` and `messages/en.tsx` hold all texts; the Vietnamese one gives the type the English one must match. Components read them
with `useT()` from `lib/i18n.ts`; functions in `lib/` take them as their first argument.

## Decisions

- **The language is chosen on the phone** (`wuw.locale` in `localStorage`), not in the address or a cookie: the pages are static and the
  service worker keeps one copy of each for offline use. A page is therefore drawn in Vietnamese first and changes when the app starts.
- **No library**: two languages need a typed object and one hook. Texts with values are functions, so each language has its own word order and plurals.
- **Vietnamese by default**, not the phone's language, so nothing changes for a partner who does nothing.
- **`en-GB`** for English dates, because it puts the day before the month as Vietnamese does.

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Each phone has its own language; the data is the same. | Pass |
| II. Simple First | No new dependency, table or endpoint. | Pass |
| III. Go Behind Thin Routes | No API change. | Pass |
| IV. Zero Cost | Nothing paid. | Pass |
| V. Meaningful Tests Only | The switch as e2e in `e2e/language.spec.ts`, offline in `e2e/offline.spec.ts`. | Pass |
| VI. Private by Default | The choice stays on the phone. | Pass |
