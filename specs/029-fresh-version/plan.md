# Implementation Plan: An Open App Gets New Versions

**Branch**: `029-fresh-version` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

Written after the implementation (#16).

## Summary

`components/providers.tsx` asks the browser for a new service worker whenever the app becomes visible. When a new one has taken over, the next
change of page reloads the app.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: none; the caches of feature 007

**External services**: none

**Testing**: e2e in `e2e/offline.spec.ts` on a production build, where the service worker is swapped while a form is open (constitution V)

**Constraints**: production builds only, like the service worker itself

**Scale/Scope**: one hook

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Not touched. | Pass |
| II. Simple First | One hook on what feature 007 built. | Pass |
| III. Go Behind Thin Routes | No API change. | Pass |
| IV. Zero Cost | One small request each time the app is opened. | Pass |
| V. Meaningful Tests Only | Both stories in one e2e test. | Pass |
| VI. Private by Default | The service worker still stores no data. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
components/providers.tsx          # useFreshVersion
e2e/offline.spec.ts
```

## Complexity Tracking

No violations against constitution v1.2.0. The order of the workflow was not kept: the owner reviewed the result, not a spec and a plan first.
