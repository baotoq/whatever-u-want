---

description: "Task list for 010-nearby-places"
---

# Tasks: Places Near Me

**Input**: Design documents from `/specs/010-nearby-places/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md)

**Tests**: Go tests for reading place IDs, source priority and the picker limit; an e2e test for every story (constitution
V). Every test uses `// Arrange`, `// Act`, `// Assert` comments. No test calls Google.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Foundational (Blocking Prerequisites)

- [X] T001 Add the position columns to ent/schema/place.go; generate ent code and the migration (data-model.md)
- [X] T002 [P] Create internal/districts/cell.go and cell_test.go: place ID → position, and only when it lies in the named district (research R1, R2)
- [X] T003 Create internal/places/position.go and position_test.go: source priority on create and update, set, drop, rejected estimates; `position` on every place object

---

## Phase 2: User Story 2 - Places get a position (Priority: P1)

- [X] T004 [US2] Return `position` from internal/mapslink/lookup.go and accept it on create and update through components/places/place-form.tsx
- [X] T005 [US2] Create internal/mapslink/find.go and internal/api/positions.go with the three routes; never log coordinates
- [X] T006 [US2] Create lib/location.ts (one request, 10 s, no storage) and components/nearby/position-controls.tsx ("Đang ở quán này", "Sai vị trí") on app/(app)/place/page.tsx
- [X] T007 [US2] Create components/nearby/find-old-places.tsx: one place after another, progress, results, the hourly limit
- [X] T008 [US2] e2e/nearby.spec.ts: "Đang ở quán này" and "Tìm vị trí cho quán cũ"

---

## Phase 3: User Story 1 - What is near us right now? (Priority: P1) 🎯 MVP

- [X] T009 [P] [US1] Create lib/nearby.ts: distance, order, texts
- [X] T010 [US1] Create app/(app)/nearby/page.tsx with filters, "Cập nhật vị trí", age of the location and "Chưa có vị trí"; link from app/(app)/page.tsx; add `/nearby` to scripts/sw.template.js
- [X] T011 [US1] e2e/nearby.spec.ts: order, moving, no position, refused; the location is in no request; e2e/offline.spec.ts: the list offline

---

## Phase 4: User Story 3 - Pick from what is near (Priority: P2)

- [X] T012 [US3] Accept `within` in internal/api/picker.go and internal/places/list.go with a picker test
- [X] T013 [US3] Add the distance to components/places/filter-sheet.tsx (picker only) and app/(app)/pick/page.tsx, with "none in range" and the number left out
- [X] T014 [US3] e2e/nearby.spec.ts: the picker with 1 km

---

## Phase 5: Polish

- [X] T015 [P] Update README.md
- [X] T016 Run `pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` and `pnpm test:e2e`
- [ ] T017 After deploy, the phone scenarios of quickstart.md

## Dependencies & Execution Order

T001 → T003 → T004, T005 → T006, T007. T002 before T003. T009 → T010. US3 needs T009 and T006's location.

## Notes

- Coordinates never reach a log
- Commit only when the owner asks; run tests before every push and pull request
