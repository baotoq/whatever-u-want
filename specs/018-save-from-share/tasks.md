---

description: "Task list for 018-save-from-share"
---

# Tasks: Save a Place from the Share Button

## Base

- [X] T001 ent/schema: `share_keys`; generate ent code and the migration
- [X] T002 internal/auth/sharekeys.go with tests

## US1: save without opening the app

- [X] T003 [US1] internal/quickadd/answer.go with tests
- [X] T004 [US1] internal/api/share.go: `POST /api/share`, sharing the saving with "Dán link"
- [X] T005 [US1] scripts/build-shortcut.mjs

## US2: set it up once

- [X] T006 [US2] Endpoints for the key in internal/api/share.go
- [X] T007 [US2] app/(app)/share/page.tsx, lib/share-key.ts, the line in components/quick-add/paste-button.tsx
- [X] T008 [US2] Sign the shortcut and offer it as public/luu-quan.shortcut

## Checks

- [X] T009 e2e/share.spec.ts
- [X] T010 README and all checks
- [ ] T011 After deploy, quickstart.md step 4 by hand
