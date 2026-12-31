# Implementation Plan: Choosing a Place Yourself

**Branch**: `036-choose-a-place` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

## Summary

Frontend only. The list, its search and filters, and the endpoints for locking in exist; what is missing is the way there and the button on a place's page.

## Decisions

- **No new list**: "Chọn quán" focuses the search box the home screen already has. A second list would need its own search and filters.
- **Locked in on the place's page, not in the list**: a tap on the list opens the place, and a button on every card would invite accidental lock-ins.
- **`LockButtons` of feature 016 unchanged**: the page offers the same days as the picker and "Nhớ quán cũ".

## API

Unchanged: `POST /api/picks` for today, `PUT /api/today/place` for the planned day.

## Constitution Check

| Principle | Result |
|---|---|
| I. Both Partners Decide | Pass: either partner may lock in, and it records who did; the other can still change it |
| II. Simple First | Pass: no new page, endpoint or dependency |
| III. Go Behind Thin Routes | Not touched |
| IV. Zero Cost | Pass |
| V. Meaningful Tests Only | Pass: `e2e/choose.spec.ts` |
| VI. Private by Default | Not touched |
