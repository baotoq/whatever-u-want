# Implementation Plan: A Place's Own Photo

**Branch**: `034-place-photo` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

## Summary

A row in `meal_photos` belongs to a meal or to a place. Checking, storing, moving to the bucket, limits, reading and deleting are then the code of features
009 and 033, unchanged.

## Data model

`meal_photos`: `pick_id` becomes nullable; new `place_id` (nullable, unique, deleted with the place). A check allows exactly one of the two.
In the bucket its files are under `meals/`, like the others.

## API

| Endpoint | Behaviour |
|---|---|
| `PUT /api/places/{id}/picture` | Multipart `large` and `small`, with the answers of `PUT /api/picks/{id}/photo`. 200 `{"id"}`; 404 for an unknown or removed place |
| `DELETE /api/places/{id}/picture` | 204; 404 when the place has no photo of its own |

Every place object gains `"ownPicture": "/api/photos/<id>" | null`. `picture` is the same address when it is set.

## Decisions

- **Not in `place_pictures`**: that table holds the TikTok cover, which must come back when the own photo is removed.
- **Saved at once**: a photo sent with the form would be lost with it when the page is left, and would hold up saving the text.

## Constitution Check

| Principle | Result |
|---|---|
| I. Both Partners Decide | Pass: either partner may add, replace and remove it |
| II. Simple First | Pass: no new table, service or dependency |
| III. Go Behind Thin Routes | Pass: `internal/photos`; versioned migration |
| IV. Zero Cost | Pass: within the limits of feature 033 |
| V. Meaningful Tests Only | Pass: Go tests on Postgres, the flow as e2e |
| VI. Private by Default | Pass: served only with a session |
