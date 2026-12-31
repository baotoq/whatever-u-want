---

description: "Task list for 026-more-ready-made-tags"
---

# Tasks: 20 More Ready-Made Tags

Written after the implementation (#13).

## US1: pick a tag instead of typing it

- [X] T001 [US1] ent/migrate/migrations/20261227171000_seed_more_tags: 20 tags, existing ones stay (data-model.md)

## US2: the app chooses them by itself

- [X] T002 [US2] internal/tiktoklink/words.json and dishes.json, with captions in classify_test.go
- [X] T003 [US2] internal/tiktoklink/food.go: "đồ ngọt" is a treat, three cuisines are meals, with tests

## Checks

- [X] T004 spec.md and data-model.md of feature 001 name the new tags
- [X] T005 Go checks, lint, the e2e suite
- [X] T006 e2e: choose a ready-made tag in the form and find it on the place: e2e/tag-picker.spec.ts

## Popular foods (2026-12-31)

- [X] T007 [US1] ent/migrate/migrations/20261231051800_seed_popular_tags: 8 tags, with a test in internal/tags/tags_test.go
- [X] T008 [US2] words.json, cravings.json and food.go know them, with captions in classify_test.go, craving_test.go and food_test.go
- [X] T009 e2e: choose all 8 in the form: e2e/tag-picker.spec.ts
