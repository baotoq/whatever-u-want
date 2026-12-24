---

description: "Task list for 016-weekly-date"
---

# Tasks: The Place for This Week's Date

## Base

- [X] T001 ent/schema: `date_plans`, `picks.meal`, `picks.agreed_at`, without `daily_suggestion`; generate ent code and the migration
- [X] T002 internal/today/plan.go with tests: usual day and meal, when a plan ends

## US1 + US2: one place, locked in ahead

- [X] T003 internal/today/today.go: read, lock, change, start over, move, reopen on the one row, with tests
- [X] T004 internal/today/settle.go: due lock-ins become picks, with tests
- [X] T005 `agreedAt` and `meal` on picks in internal/picker, internal/history and internal/places
- [X] T006 Endpoints in internal/api
- [X] T007 lib/today.ts and components/today: card, day sheet; offline until the day is over
- [X] T008 Show when a meal was locked in ahead: card, picker, history, detail view

## US3: suggestions

- [X] T009 internal/tiktoklink/food.go with tests: kinds of food and meal
- [X] T010 internal/picker: variety and meal, with tests; the picker sends the meal
- [X] T011 New time limits in internal/picker and internal/places, texts in "Nhớ quán cũ" and the detail view

## US4: last meal

- [X] T012 internal/today/last_meal.go: 7 days for the line, "Không đi" and undo, with tests
- [X] T013 components/today/last-meal-line.tsx

## US5: a particular place

- [X] T014 `PUT /api/today/place` with tests; components/today/lock-buttons.tsx in the picker and "Nhớ quán cũ"

## US6: calendar

- [X] T015 app/calendar/[file]/route.ts, lib/calendar.ts, links in the day sheet

## Checks

- [X] T016 e2e/week.spec.ts for every story; today, tidy, missed, rating and offline specs follow the new behaviour
- [X] T017 README and all checks
- [ ] T018 After deploy, quickstart.md step 6 by hand
- [ ] T019 In the next release: migration that drops `daily_suggestions`
