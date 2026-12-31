# Implementation Plan: Several Photos per Place, and the Camera

**Branch**: `040-several-place-photos` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

## Data model

`meal_photos`: `place_id` is no longer unique. New `upload_key` (nullable, unique per place) and `cover_at` (nullable). A place's photos are ordered by
`cover_at` descending, then by when they were added. Existing rows stay as they are.

## API

These replace `PUT` and `DELETE /api/places/{id}/picture` of feature 034.

| Endpoint | Behaviour |
|---|---|
| `POST /api/places/{id}/pictures` | Multipart `large`, `small` and `key` (a UUID made by the phone). 200 `{"id"}`, also when the key was sent before; 404; 409 `too_many` |
| `PUT /api/places/{id}/pictures/{picture}/cover` | 204; 404 |
| `DELETE /api/places/{id}/pictures/{picture}` | 204; 404 |

Every place object has `"ownPictures": ["/api/photos/<id>", …]`, the cover first, instead of `ownPicture`.

## Decisions

- **A queue outside the page** (`lib/place-pictures.ts`): photos go on being sent when the edit page is left. It is emptied on signing out.
- **A key per upload**: adding is not a replacement any more, so a second try must be recognisable.
- **Two file inputs**: `capture="environment"` makes a phone open the camera and leaves no way to the library. Browsers on computers ignore it, so the
  button only shows with `pointer: coarse`.
- **The camera takes one photo at a time**: that is how `capture` works. For more, tap again.

## Constitution Check

| Principle | Result |
|---|---|
| I. Both Partners Decide | Pass: either partner may add, delete and choose the cover |
| II. Simple First | Pass: no new table, service or dependency |
| III. Go Behind Thin Routes | Pass: `internal/photos`; versioned migration |
| IV. Zero Cost | Pass: within the limits of feature 033 |
| V. Meaningful Tests Only | Pass: Go tests on Postgres, the flows as e2e |
| VI. Private by Default | Pass: served only with a session |
