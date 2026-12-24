---

description: "Task list for 016-weekly-date"
---

# Tasks: The Place for This Week's Date

## Base

- [ ] T001 ent/schema: `date_plans`, `picks.meal`, `picks.agreed_at`, without `daily_suggestion`; generate ent code and the migration
- [ ] T002 internal/today/plan.go with tests: usual day and meal, when a plan ends

## US1 + US2: one place, locked in ahead

- [ ] T003 internal/today/today.go: read, lock, change, start over, move, reopen on the one row, with tests
- [ ] T004 internal/today/settle.go: due lock-ins become picks, with tests
- [ ] T005 `agreedAt` and `meal` on picks in internal/picker, internal/history and internal/places
- [ ] T006 Endpoints in internal/api
- [ ] T007 lib/today.ts and components/today: card, day sheet; offline until the day is over
- [ ] T008 Show when a meal was locked in ahead: card, picker, history, detail view

## US3: suggestions

- [ ] T009 internal/tiktoklink/food.go with tests: kinds of food and meal
- [ ] T010 internal/picker: variety and meal, with tests; the picker sends the meal
- [ ] T011 New time limits in internal/picker and internal/places, texts in "Nhớ quán cũ" and the detail view

## US4: last meal

- [ ] T012 internal/today/last_meal.go: 7 days for the line, "Không đi" and undo, with tests
- [ ] T013 components/today/last-meal-line.tsx

## US5: a particular place

- [ ] T014 `PUT /api/today/place` with tests; components/today/lock-buttons.tsx in the picker and "Nhớ quán cũ"

## US6: calendar

- [ ] T015 app/calendar/[file]/route.ts, lib/calendar.ts, links in the day sheet

## Checks

- [ ] T016 e2e/week.spec.ts for every story; today, tidy, missed, rating and offline specs follow the new behaviour
- [ ] T017 README and all checks
- [ ] T018 After deploy, quickstart.md step 6 by hand
- [ ] T019 In the next release: migration that drops `daily_suggestions`
