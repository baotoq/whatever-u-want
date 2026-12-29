---

description: "Task list for 032-branches"
---

# Tasks: Branches of a Place

## US1: save branches

- [X] T001 [US1] ent/schema/branch.go and the migration (data-model.md)
- [X] T002 [US1] internal/places/branches.go: validate and save, with tests; the duplicate warning in mapsid.go
- [X] T003 [US1] components/places/branch-fields.tsx in the form; lib/draft.ts keeps them unsaved

## US2: go to the right one

- [X] T004 [US2] The area filter and suggestions: internal/places/{list,areas}.go with tests, lib/offline-filter.ts
- [X] T005 [US2] The closest branch: lib/nearby.ts; internal/today/close_by.go with a test
- [X] T006 [US2] A pin per branch: lib/map.ts, components/map/places-map.tsx
- [X] T007 [US2] components/places/maps-link.tsx on the page of a place, the picker, the card for the next date and "Nhớ quán cũ"

## Checks

- [X] T008 e2e/branches.spec.ts, README and all checks
- [ ] T009 On an iPhone, quickstart.md steps 1 to 4 by hand
