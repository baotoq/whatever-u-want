# Implementation Plan: Going Back Goes Back

**Branch**: `030-going-back` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

Written after the implementation (#18).

## Summary

`useGoBack` in `lib/go-back.ts` looks at the entry before the current one. If it is the wanted page, it goes back; if not, it replaces the current
page. `components/back-button.tsx` is the one arrow for all pages.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: none

**External services**: none

**Testing**: e2e in `e2e/go-back.spec.ts` (constitution V)

**Target Platform**: browsers with and without the Navigation API

**Scale/Scope**: 12 pages, the notice for pages that need a connection, and saving

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Not touched. | Pass |
| II. Simple First | One hook, one component; the copies on the pages are gone. | Pass |
| III. Go Behind Thin Routes | No API change. | Pass |
| IV. Zero Cost | Nothing new. | Pass |
| V. Meaningful Tests Only | Three ways out of the edit page as e2e. | Pass |
| VI. Private by Default | The history is only read in the browser. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
lib/go-back.ts
components/back-button.tsx
components/requires-connection.tsx
app/(app)/**/page.tsx             # every page with an arrow
e2e/go-back.spec.ts
```

## Complexity Tracking

No violations against constitution v1.2.0. The order of the workflow was not kept: the owner reviewed the result, not a spec and a plan first.
