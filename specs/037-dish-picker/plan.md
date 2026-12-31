# Implementation Plan: Dishes Picked from a List

**Branch**: `037-dish-picker` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

## Summary

`components/places/dish-picker.tsx` replaces the text box in the place form. `lib/dishes.ts` ranks and groups the dishes. No change to the database or the API.

## Decisions

- **`dishes` stays one text, joined with ", "**: search, cravings, TikTok and the offline copy read it as it is, and old places need no migration.
- **One list**: `internal/tiktoklink/dishes.json` is imported by the web app too, so a dish added there can be both read from a caption and picked.
- **The couple's own dishes come from the stored copy of the places** (feature 007), so there is no new endpoint.

## Constitution Check

| Principle | Result |
|---|---|
| I. Both Partners Decide | Pass: a dish one partner wrote is offered to both |
| II. Simple First | Pass: no new table, endpoint or dependency |
| III. Go Behind Thin Routes | Pass: no server change |
| IV. Zero Cost | Pass |
| V. Meaningful Tests Only | Pass: the flows and the ranking rules |
| VI. Private by Default | Pass: no data leaves the app |
