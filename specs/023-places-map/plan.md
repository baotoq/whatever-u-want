# Implementation Plan: Map of Saved Places

**Branch**: `023-places-map` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

`app/(app)/map/page.tsx` splits the places already loaded for the list into those with and without a position (feature 010).
`components/map/places-map.tsx` draws the first with MapLibre GL JS on OpenFreeMap tiles; `lib/map.ts` groups pins and decides which names fit.

## Technical Context

**Stack**: one new dependency, `maplibre-gl`

**Storage**: no change

**External services**: OpenFreeMap, from the browser, on this page only

**Testing**: e2e in `e2e/map.spec.ts` with the map service stubbed (constitution V)

**Constraints**: $0/month; no key; no data of the couple to the map service

**Scale/Scope**: 2 users, a few hundred places

Design decisions: [research.md](./research.md).

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Both see the same map. | Pass |
| II. Simple First | One new dependency, no table or endpoint. | Pass |
| III. Go Behind Thin Routes | No API change. | Pass |
| IV. Zero Cost | OpenFreeMap is free, without a key or a card. | Pass |
| V. Meaningful Tests Only | `e2e/map.spec.ts`, with the map service stubbed. | Pass |
| VI. Private by Default | The map service sees the viewed area, no names or notes. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
app/(app)/map/page.tsx
components/map/places-map.tsx     # map and pins
components/nearby/places-without-position.tsx   # shared with "Gần đây"
lib/map.ts                        # with and without a position, grouping, names
e2e/map.spec.ts
```

## Complexity Tracking

No violations against constitution v1.2.0.
