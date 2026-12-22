---

description: "Task list for 011-ready-suggestion"
---

# Tasks: A Place Ready When the App Opens

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md),
[contracts/api.md](./contracts/api.md)

**Tests**: Postgres tests for the rules and an e2e test for every story. `// Arrange`, `// Act`, `// Assert` comments.

## Phase 1: Foundational

- [X] T001 Create ent/schema/daily_suggestion.go and add `outcome` to ent/schema/pick.go; generate ent code and the migration, which sets existing lock-ins to `skipped`
- [X] T002 Split `Lock` in internal/picker/picker.go so it can run inside another transaction

## Phase 2: User Stories 1 and 2 - One tap, or another one (Priority: P1) 🎯 MVP

- [X] T003 [US1] Create internal/today/today.go: read and create the day's suggestion, lock in once
- [X] T004 [US2] In internal/today/today.go: change once per place, all turned down, start over
- [X] T005 [US1] Create internal/api/today.go with the routes; add `today` to internal/api/offline.go
- [X] T006 [US1] [US2] internal/today/today_test.go (quickstart.md)
- [X] T007 [US1] Create lib/today.ts and components/today/today-card.tsx; use it in app/(app)/page.tsx, with the stored card and a placeholder of the same height

## Phase 3: User Story 3 - "Đã đi" marks itself (Priority: P2)

- [X] T008 [US3] Create internal/today/settle.go and run it before every signed-in request in internal/api/router.go and internal/api/offline.go
- [X] T009 [US3] Create internal/today/yesterday.go: yesterday's line, "Không đi", undo
- [X] T010 [US3] internal/today/settle_test.go
- [X] T011 [US3] Create components/today/yesterday-line.tsx

## Phase 4: End-to-end tests and polish

- [X] T012 e2e/today.spec.ts for the three stories; the card in e2e/offline.spec.ts; replace e2e/ageplace with e2e/shifttime for places and lock-ins; keep other tests inside the list
- [X] T013 [P] Update README.md
- [X] T014 Run `pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` and `pnpm test:e2e`
- [ ] T015 After deploy, quickstart.md by hand on two phones

## Dependencies

T001 → T002 → T003 → T004 → T005 → T007. T008 → T009 → T011. T012 last.
