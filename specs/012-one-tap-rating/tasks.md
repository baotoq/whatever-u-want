---

description: "Task list for 012-one-tap-rating"
---

# Tasks: One-Tap Rating

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md),
[contracts/api.md](./contracts/api.md)

## Phase 1: Foundational

- [ ] T001 Create ent/schema/rating.go with its edges; generate ent code and the migration
- [ ] T002 Put `ratings` on every place object in internal/places
- [ ] T003 Create internal/ratings/ratings.go and ratings_test.go: rate, replace, remove, refuse blacklisted and foreign meals

## Phase 2: User Story 1 - One tap about yesterday (Priority: P1) 🎯 MVP

- [ ] T004 [US1] Extend internal/today/yesterday.go: line, "Không đi" and undo with ratings; tests
- [ ] T005 [US1] Create internal/api/ratings.go and register the routes
- [ ] T006 [US1] Create components/ratings/ and use it in components/today/yesterday-line.tsx

## Phase 3: User Story 2 - Suggestions learn from it (Priority: P1)

- [ ] T007 [US2] Chances in internal/picker/choose.go and picker.go, with tests for the proportions
- [ ] T008 [US2] Offer to blacklist when both rated "Dở"

## Phase 4: User Story 3 - See and change ratings (Priority: P2)

- [ ] T009 [US3] Faces in app/(app)/place/page.tsx, "Cả hai mê" in components/places/place-card.tsx

## Phase 5: Polish

- [ ] T010 e2e/rating.spec.ts for the three stories
- [ ] T011 [P] Update README.md
- [ ] T012 Run `pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` and `pnpm test:e2e`
- [ ] T013 After deploy, quickstart.md by hand on two phones
