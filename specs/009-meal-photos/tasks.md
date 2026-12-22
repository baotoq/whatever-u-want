---

description: "Task list for 009-meal-photos"
---

# Tasks: Meal Photos

**Input**: Design documents from `/specs/009-meal-photos/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md)

**Tests**: Only for rules that can break: metadata removal, refusing non-images, replacing, cascade, the cap, and one
Playwright flow. Every test uses `// Arrange`, `// Act`, `// Assert` comments.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US3)

## Phase 1: Foundational (Blocking Prerequisites)

- [ ] T001 Create ent/schema/meal_photo.go with a unique, cascading edge to pick and an edge to partner; generate ent code and the migration in ent/migrate/migrations (data-model.md)
- [ ] T002 [P] Create internal/photos/image.go and image_test.go: read dimensions first, decode, re-encode at quality 82; cases for location data, PNG, cut-off file, too many pixels (research R3)
- [ ] T003 Create internal/photos/photos.go and photos_test.go: save or replace under a lock on the lock-in, remove, read by ID and size, list for a place, 750 MB cap (research R1, R6)

---

## Phase 2: User Story 1 - Add a photo to a meal (Priority: P1) 🎯 MVP

**Goal**: A photo on a lock-in, visible to both

**Independent Test**: add a photo to a lock-in, open the history as the other partner, see it with who added it

- [ ] T004 [US1] Add the photo to history entries in internal/history/timeline.go without reading image columns, with a test case (research R7)
- [ ] T005 [US1] Create internal/api/photos.go and register the five routes in internal/api/router.go; 1.2 MB body limit, `no-store`, `nosniff`
- [ ] T006 [P] [US1] Create lib/photos.ts (types, shrinking to 1600 and 320 px with quality steps, upload with a 30 s limit) and let lib/api.ts send `FormData`
- [ ] T007 [US1] Create components/history/meal-photo.tsx (add, preview, sending, retry, small photo, full screen) and use it in components/history/history-entry.tsx; disabled offline, placeholder when a photo cannot load

---

## Phase 3: User Story 2 - Change or remove a photo (Priority: P2)

- [ ] T008 [US2] Add "Đổi ảnh" and "Xoá ảnh" with confirmation to the full-screen view in components/history/meal-photo.tsx; the old photo stays when sending fails
- [ ] T009 [US2] Mention the photo in the prompt for deleting a lock-in in components/history/history-entry.tsx

---

## Phase 4: User Story 3 - What did we eat there? (Priority: P3)

- [ ] T010 [US3] Create components/history/place-photos.tsx (12 newest, the rest on request) and use it in app/(app)/place/page.tsx; nothing shows without photos

---

## Phase 5: Polish

- [ ] T011 Write e2e/meal-photo.spec.ts: add, full screen, place page, remove, and 401 without a session
- [ ] T012 [P] Update README.md
- [ ] T013 Run `pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` and `pnpm test:e2e`
- [ ] T014 After deploy, the phone scenarios of quickstart.md, including the size of 10 real photos

## Dependencies & Execution Order

T001 → T003 → T004, T005 → T007 → T008, T009. T006 before T007. T010 needs T005. T011 last.

## Notes

- Image data never reaches a log or a list response
- Commit only when the owner asks; run tests before every push and pull request
