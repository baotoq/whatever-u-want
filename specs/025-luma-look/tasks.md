---

description: "Task list for 025-luma-look"
---

# Tasks: One Look for the Whole App

Written after the implementation; the numbers name the pull requests.

## US1: see what can be tapped

- [X] T001 [US1] app/(app)/page.tsx and pick/page.tsx: the links to other pages are buttons with a border (#1)
- [X] T002 [US1] app/globals.css: the hand on every enabled button (#12)
- [X] T003 [US1] components/ui/chip.tsx for tags and filters, same width chosen or not; used in components/places/filter-sheet.tsx and tag-picker.tsx (#12)
- [X] T004 [US1] components/ui/button.tsx: icon buttons take a tap in 44 px (#12)
- [X] T005 [US1] A reaction to the mouse on ratings, days, meals, the status switch and photos (#12)

## US2: the same thing looks the same

- [X] T006 [US2] components.json and components/ui in the style Luma (#3)
- [X] T007 [US2] Cards, notices and sheets in app/ and components/ in Luma's card shape (#3)
- [X] T008 [US2] components/places/tag-picker.tsx: a chosen tag in light grey (#15)

## Checks

- [X] T009 e2e/tag-picker.spec.ts: the hand, the focus; the whole e2e suite
- [ ] T010 [US2] app/layout.tsx, app/manifest.ts and app/icon.svg: the browser's bar and the app icon are still orange , unlike the screens; for the owner to decide
