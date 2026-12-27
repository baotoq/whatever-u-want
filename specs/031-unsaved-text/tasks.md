---

description: "Task list for 031-unsaved-text"
---

# Tasks: Unsaved Text Is Not Lost

Written after the implementation, which is in review as #21. Checked tasks are done there, not on `main` yet.

## US1: asked before leaving

- [X] T001 [US1] components/places/leave-guard.tsx: the question for links and `data-leaves`
- [X] T002 [US1] components/auth-gate.tsx: "Đăng xuất" asks and drops all drafts

## US2: kept after a swipe

- [X] T003 [US2] lib/draft.ts: read, save, drop (data-model.md)
- [X] T004 [US2] components/places/place-form.tsx: keep on every change, put back on opening, drop with undo
- [X] T005 [US2] components/places/leave-guard.tsx: the way back after a swipe

## US3: the other partner's changes stay

- [X] T006 [US3] lib/draft.ts: put back only what was changed

## Checks

- [X] T007 e2e/unsaved.spec.ts for the three stories; e2e/offline.spec.ts answers the question
- [ ] T008 On an iPhone, quickstart.md step 5 by hand
- [ ] T009 README.md: describe the feature
