---

description: "Task list for 024-regulars"
---

# Tasks: Regulars

Written after the implementation; the numbers name the pull requests.

## US1: mark a regular

- [X] T001 [US1] ent/schema/place.go: `places.regular` (data-model.md); generate ent code and the migration (#2)
- [X] T002 [US1] internal/places/mutations.go: `SetRegular`, with tests; routes in internal/api/places.go and router.go (#2)
- [X] T003 [US1] A regular counts as visited, "Muốn thử" ends it: internal/places/mutations.go, with tests; migration `regulars_are_visited` (#20)
- [X] T004 [US1] internal/today/last_meal.go: "Không đi" leaves a regular visited (#20)
- [X] T005 [US1] The switch in app/(app)/place/page.tsx; one label from components/places/status-badge.tsx on cards and in the picker (#20)

## US2: only regulars

- [X] T006 [US2] internal/places/list.go and internal/api/picker.go: the filter, with tests (#6, #20)
- [X] T007 [US2] lib/filters.ts, lib/offline-filter.ts, components/places/filter-sheet.tsx (#6, #20)

## Checks

- [X] T008 e2e/regular.spec.ts for both stories, the filter offline in e2e/offline.spec.ts
- [X] T009 README, contracts of features 001 and 002, all checks
- [X] T010 A Go test that "Không đi" leaves a regular visited (FR-005): internal/today/settle_test.go
