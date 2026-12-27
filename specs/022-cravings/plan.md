# Implementation Plan: What Are You Craving?

**Branch**: `022-cravings` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Twelve buttons on the home screen open `/pick?craving=<id>`. `POST /api/picker/suggest` takes an optional `craving` and draws only from places
whose name, dishes or tags match its word list in `internal/tiktoklink/cravings.json`.

## Decisions

- **Word lists, not a new field**: they use the matcher that already reads food from TikTok captions, so every saved place works at once.
- **Matched on the server**, next to the other word lists. Suggesting needs a connection already.
- **The craving and its filters live in the address**, not in the saved picker filters: a craving lasts one meal, and leftover filters would leave
  a tap without an answer.

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Either partner can tap, skip and lock in as in the picker. | Pass |
| II. Simple First | No new table, endpoint or dependency. | Pass |
| III. Go Behind Thin Routes | The route validates the craving; the matching is in `internal/`. | Pass |
| IV. Zero Cost | Nothing paid, no AI. | Pass |
| V. Meaningful Tests Only | Word lists and the draw in Go tests; the main flow in `e2e/craving.spec.ts`. | Pass |
| VI. Private by Default | Same signed-in endpoint. | Pass |
