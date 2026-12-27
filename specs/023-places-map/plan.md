# Implementation Plan: Map of Saved Places

**Branch**: `023-places-map` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

`app/(app)/map/page.tsx` splits the places already loaded for the list into those with and without a position (feature 010).
`components/map/places-map.tsx` draws the first with MapLibre GL JS on OpenFreeMap tiles; `lib/map.ts` groups pins and decides which names fit.

## Decisions

- **OpenFreeMap** (style Positron): free without limits, key or registration, and grey, so the pins stand out. It has no SLA, so a failure
  leaves a message and the rest of the page working.
- **MapLibre GL JS**: the client OpenFreeMap supports; it adds the required credits itself. It is loaded only on the map page.
- **Pins are HTML buttons**, not a map layer: a couple has at most a few hundred places, and buttons work with screen readers and tests.
- **Grouping is done here**, not by a MapLibre source, because only HTML pins need it: at each zoom, pins closer than 32 px become one.
- **No API change**: positions were already part of each place.

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Both see the same map. | Pass |
| II. Simple First | One new dependency, no table or endpoint. | Pass |
| III. Go Behind Thin Routes | No API change. | Pass |
| IV. Zero Cost | OpenFreeMap is free, without a key or a card. | Pass |
| V. Meaningful Tests Only | `e2e/map.spec.ts`, with the map service stubbed. | Pass |
| VI. Private by Default | The map service sees the viewed area, no names or notes. | Pass |
