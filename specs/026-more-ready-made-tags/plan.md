# Implementation Plan: 20 More Ready-Made Tags

**Branch**: `026-more-ready-made-tags` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

Written after the implementation (#13).

## Summary

A migration adds the tags and skips names that exist. The word lists of feature 008 learn their words, and the dish list their dishes. The rule
of feature 019 for cafés and desserts knows "đồ ngọt" and three more cuisines.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: 20 rows in `tags`; no schema change

**External services**: none

**Testing**: word lists as tables in Go. There is no e2e test for the new tags (see Complexity Tracking)

**Constraints**: $0/month

**Scale/Scope**: 30 ready-made tags

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Tags are shared; either edits them. | Pass |
| II. Simple First | Data and word lists only. | Pass |
| III. Go Behind Thin Routes | No route change; versioned migration. | Pass |
| IV. Zero Cost | No AI, no service. | Pass |
| V. Meaningful Tests Only | Captions and kinds of place as tables; no e2e. | Violation |
| VI. Private by Default | Not touched. | Pass |

## Project Structure

```text
ent/migrate/migrations/20261227171000_seed_more_tags.{up,down}.sql
internal/tiktoklink/
├── words.json, dishes.json       # words per tag, tags per dish
├── food.go                       # "đồ ngọt" is a treat, three cuisines are meals
└── {classify,food}_test.go
```

## Complexity Tracking

| Violation | Why it happened | What is missing |
|---|---|---|
| Principle V: no e2e test names the new tags | They go through the tag field, which `e2e/tag-picker.spec.ts` and `e2e/tiktok-link.spec.ts` cover with other tags | T006 in [tasks.md](./tasks.md) |

The order of the workflow was not kept: the owner reviewed the result, not a spec and a plan first.
