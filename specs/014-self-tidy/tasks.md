---

description: "Task list for 014-self-tidy"
---

# Tasks: The App Tidies Up by Itself

- [X] T001 ent/schema/place.go and turn_down.go; generate ent code and the migration
- [X] T002 [US1] internal/tiktoklink/place.go with tests
- [X] T003 [US1] internal/autofill/autofill.go with tests: sources, order, untouched fields, older places
- [X] T004 [US2] States on edit in internal/places/mutations.go; `autoFilled` on every place
- [X] T005 [US1] Call it after saving and before signed-in requests in internal/api
- [X] T006 [US3] internal/places/turndowns.go; record in internal/today and internal/picker; chances in choose.go; tests
- [X] T007 [US3] Endpoint to end it; passes from app/(app)/pick/page.tsx
- [X] T008 [US2] [US3] components/places/self-tidy.tsx in the detail view
- [X] T009 e2e/tidy.spec.ts for every story
- [X] T010 README and all checks
- [ ] T011 After deploy, quickstart.md step 5 by hand
