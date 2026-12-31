# Implementation Plan: Cinemas and Good Seats

**Branch**: `039-cinema-seats` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

## Summary

Two tables, `cinemas` and `cinema_seats`, behind `internal/cinemas` and `/api/cinemas`. Pages under `/cinemas`, reached from the "Đi chơi" row on the home screen (`components/home/outings-nav.tsx`), which later kinds of outings join.

## Decisions

- **Own tables, not a kind of place**: dishes, prices, tags, statuses, lock-ins and ratings mean nothing for a cinema, and everything that suggests a meal reads `places`. Apart, a cinema cannot leak into it.
- **The advice is worked out on the server when read**, from the seats, so it is never out of date and is covered by Go tests.
- **A seat is noted or removed, not edited**: noting it again takes the same few taps.
- **Removed rows keep a `removed_at`**, which is what the undo clears.
- **The Maps lookup of feature 003 is reused** for the name and the area.

## Tests

- `internal/cinemas/advice_test.go`: the rules of the advice.
- `internal/cinemas/cinemas_test.go`: storing, order, undo and refused input, against Postgres.
- `e2e/cinemas.spec.ts`: the main flow on two phones, the hints, the form, and that a cinema stays out of the food list and the picker.

## Constitution Check

| Principle | Result |
|---|---|
| I. Both Partners Decide | Pass: opinions are kept per partner; one dislike is enough to not offer a seat |
| II. Simple First | Pass: no new service or dependency |
| III. Go Behind Thin Routes | Pass |
| IV. Zero Cost | Pass |
| V. Meaningful Tests Only | Pass |
| VI. Private by Default | Pass: every endpoint needs a partner |
