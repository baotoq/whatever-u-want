---

description: "Task list for 006-share-target"
---

# Tasks: Share From Other Apps

**Input**: Design documents from `/specs/006-share-target/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/share.md](./contracts/share.md)

**Tests**: One Playwright file in the production-build project, because the service worker only
registers there (research R6). Every test uses `// Arrange`, `// Act`, `// Assert` comments.

**Organization**: Tasks are grouped by user story so each story can be implemented and checked on
its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US3)
- Paths are relative to the repository root

## Phase 1: Setup

- [X] T001 Rename the Playwright project `offline` to `production` in playwright.config.ts and make it run `e2e/offline.spec.ts` and `e2e/share.spec.ts`; the dev project ignores both

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Receiving the share on the device and turning it into form values

- [X] T002 Add `share_target` (`/share`, `POST`, `multipart/form-data`, params `title`, `text`, `url`) to app/manifest.ts (contracts/share.md)
- [X] T003 In scripts/sw.template.js, answer `POST /share` before the GET-only check: read `formData()`, put `{title, text, url, receivedAt}` as JSON in cache `wuw-share` at `/__share`, respond `303` to `/share`; add `/share` to `SHELL_ROUTES` (research R1)
- [X] T004 [P] Create lib/share.ts: `parseShare({title, text, url})` per research R2 and data-model.md (links found in text and url and kept once, first Maps link via `looksLikeMapsLink`, name from the first line before it or the title, note with text first and other links after, limits of `lib/places.ts` in code points with links never cut, `truncated`, `noLink`); `savePendingShare`, `takePendingShare` (24-hour rule, removes on read), `hasPendingShare`; draft helpers for `sessionStorage["wuw.place-draft"]`
- [X] T005 Create app/share/page.tsx outside the signed-in layout: read and delete the `wuw-share` cache entry, store it with `savePendingShare`, `router.replace("/places/new?from=share")`; with no entry, go to `/places/new`; show only "Đang mở..." (contracts/share.md)

**Checkpoint**: posting a share in a production build lands on `/places/new?from=share`

---

## Phase 3: User Story 1 + 2 - Share from Maps or a social post (Priority: P1) 🎯 MVP

**Goal**: "Thêm quán" opens filled from the share: Maps link and name, or the post in the note

**Independent Test**: share a Maps place and a TikTok post; each opens the filled form; nothing is
saved until "Lưu quán"

- [X] T006 [US1] In app/(app)/places/new/page.tsx, read `from=share` from `window.location.search` in an effect; with a pending share, open `PlaceForm` with `parseShare` values and show "Từ nội dung được share", plus "Không thấy link nào" (`noLink`) and "Đã rút gọn cho vừa" (`truncated`); without, open the empty form
- [X] T007 [US1] In components/places/place-form.tsx: run the Maps lookup once on mount for a new place whose initial `mapsUrl` looks like a Maps link (research R5); run the duplicate-name check for a new place's prefilled name (only an edit skips its own initial name)
- [X] T008 [US1] Write e2e/share.spec.ts cases: a Maps share (name is the first line, the full Maps link in its field, the address in the note, the POST answered by the worker); a long TikTok caption (name and Maps field empty, note ends with the whole link, shortened message); plain text (note, "no link" message)

**Checkpoint**: quickstart local check and e2e cases pass

---

## Phase 4: User Story 3 - Share before signing in (Priority: P2)

- [X] T009 [US3] In app/signin/page.tsx, after a successful sign-in go to `/places/new?from=share` when `hasPendingShare()`, otherwise `/` (FR-014)
- [X] T010 [US3] e2e case: not signed in, post a share, see the sign-in screen with no place data, sign in, see the filled form

---

## Phase 5: Edge - unsaved form when a share arrives (FR-012)

- [X] T011 In components/places/place-form.tsx add an `onValuesChange` callback; in app/(app)/places/new/page.tsx save the values as a draft while typing, clear it on save and on unmount, read it only with `from=share`, and when both a draft and a share exist ask "Thay bằng nội dung vừa share?" (yes uses the share, no restores the draft) (research R4)
- [X] T012 e2e case: type a name in "Thêm quán", post a share from the same window, answer "Không", the typed name is back

---

## Phase 6: Polish

- [X] T013 Run `pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` and `pnpm test:e2e`
- [X] T014 [P] Update README.md: sharing to the app on Android, the `production` e2e project
- [ ] T015 After deploy, the Android scenarios of quickstart.md on a phone (reinstall the app if it is not in the share menu)

## Dependencies & Execution Order

T001 before the e2e tasks; T002–T005 before the stories; T004 before T006; T006 before T011.

## Notes

- Shared content never reaches the server before "Lưu quán": the worker answers `POST /share`
- Commit only when the owner asks; run tests before every push and pull request
