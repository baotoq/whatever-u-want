# Implementation Plan: A Corner for Shopping

**Spec**: [spec.md](./spec.md)

## Approach

A shop shares nearly everything with a place to eat at (branches, Maps links, positions, photos, status, deleting), so it is a place of another kind rather than a table of its own.

- `places.kind` and `tags.kind` (`food`, `shopping`), default `food`. Tag names are unique within a kind.
- `GET /api/places`, `/api/places/check-name` and `/api/tags` take `kind`, food when absent, so older clients never see a shop. `POST` takes it too.
- Food only: `EligiblePlaces` (picker, cravings, weekly date), `Lockable`, close-by places, missed places, taste, automatic tags, quick add.
- `lib/kinds.ts` holds what differs per kind; `useT(kind)` lays the texts of a kind over the common ones.
- The home screen and `/shopping` share `components/places/place-list.tsx`.

## Constitution Check

One app, one database, no new dependency. Both partners see and change shops alike.

## Migration

`add_kinds` replaces the unique index on tag names. Until the new version is live, a few minutes at most, the old one cannot save tags on a place.
