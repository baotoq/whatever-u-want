---

description: "Task list for 005-meal-history"
---

# Tasks: Meal History

**Input**: Design documents from `/specs/005-meal-history/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md)

**Tests**: Included where Constitution V requires them (research R8): a unit test for the summary
ranking, integration tests on the local Postgres for paging, Vietnam days and months, and
deletion, and one Playwright flow. Every test uses `// Arrange`, `// Act`, `// Assert` comments.

**Organization**: Tasks are grouped by user story so each story can be implemented and checked on
its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Paths are relative to the repository root (single Next.js project, Go module at the root)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Nothing to install and no migration (data-model.md); the branch is rebased on `main`
with features 003 and 004

- [X] T001 Confirm the local dev database is at the latest migration with `go run ./cmd/migrate up` (no change expected)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The package, shared helpers and client types every story uses

- [X] T002 Create the package internal/history with `vietnamDay(t time.Time) string` (`YYYY-MM-DD` in `places.Vietnam`) and `monthRange(month string) (start, end time.Time, err error)` for `YYYY-MM` in `UTC+7` (data-model.md "Derived: monthly summary")
- [X] T003 [P] Create lib/history.ts with the types from contracts/api.md (`HistoryEntry`, `HistoryPage`, `MonthSummary`) and add `history: ["picks", "history"]` and `summary: (month: string) => ["picks", "summary", month]` to lib/query-keys.ts

**Checkpoint**: `pnpm go:vet` and `pnpm exec tsc --noEmit` green

---

## Phase 3: User Story 1 - Where have we eaten lately? (Priority: P1) 🎯 MVP

**Goal**: Every lock-in, newest first, grouped by Vietnam day, with who and when, and the day's
pick marked

**Independent Test**: Lock in 5 places over 3 days, two on the same day by different partners;
on the other partner's phone all 5 appear under the right days, newest first, with partner and time

- [X] T004 [US1] Implement `Timeline(ctx, client, before string, now time.Time) (Page, error)` in internal/history/timeline.go per research R2 and R4: decode the base64url cursor `<RFC3339Nano>|<uuid>` (malformed → `httpx.FieldErrors{"before": "invalid"}`), query picks with place and partner ordered `picked_at DESC, id DESC`, 31 rows, `picked_at < t OR (picked_at = t AND id < id)`; build entries with `day` and the small place view (`removed`, `restorable` against `places.RestoreWindow`); `next` from the 30th entry when a 31st exists; `today` from `vietnamDay(now)`
- [X] T005 [US1] Integration-test T004 in internal/history/history_test.go: 35 picks over several days → pages of 30 and 5 with no gap or repeat and `next` null on the last; a pick at 23:30 and one at 00:30 `UTC+7` get different `day`s; a malformed `before` is a field error
- [X] T006 [US1] Add internal/api/history.go with `listPicks` (reads `before` from the query) and register `GET /api/picks` in internal/api/router.go
- [X] T007 [P] [US1] Add `groupByDay(entries, today)` to lib/history.ts: groups by `day` in timeline order, labels "Hôm nay", "Hôm qua" or a `vi-VN` weekday and date, and marks as "Chốt cuối" the first entry of each day whose place is not removed (research R3)
- [X] T008 [US1] Create components/history/history-entry.tsx: time of day of `at` formatted with `Intl.DateTimeFormat("vi-VN", { timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" })` (named zone as built, for older Safari), place name and area, partner display name, "Chốt cuối" badge
- [X] T009 [US1] Create app/(app)/history/page.tsx: back link, title "Lịch sử ăn uống", `useInfiniteQuery` over `GET /api/picks` with `next` as the page param, day groups from T007, an `IntersectionObserver` sentinel that fetches the next page, "Đang tải..." and error states, and the empty state "Chưa chốt quán nào" with a button to `/pick` (FR-001 to FR-006)
- [X] T010 [P] [US1] Add a "Lịch sử" link to the nav in app/(app)/page.tsx next to "Nhớ quán cũ"
- [X] T011 [P] [US1] Add a "Lịch sử" button on app/(app)/pick/page.tsx next to "Nhớ quán cũ"

**Checkpoint**: quickstart scenarios 1–3, 10, 10b and 11 pass

---

## Phase 4: User Story 2 - History stays truthful (Priority: P1)

**Goal**: Blacklisted, removed and renamed places keep their entries, with markers and the right
link

**Independent Test**: Lock in A, B and C; blacklist A, remove B, rename C; the history shows A
"Đã chê", B "Đã xóa", C with its new name

- [X] T012 [US2] Extend the T005 test in internal/history/history_test.go: entries of a blacklisted place and a removed place are present; `restorable` is true for a place removed 10 days ago and false for one removed 31 days ago; a renamed place shows its current name
- [X] T013 [US2] In components/history/history-entry.tsx show "Đã chê" for `status = blacklisted` and "Đã xóa" for `removed`; link to `/places/{id}` when not removed, to `/removed` when `restorable`, and render no link otherwise (FR-006 to FR-008)

**Checkpoint**: quickstart scenarios 4 and 5 pass

---

## Phase 5: User Story 3 - A small look back at the month (Priority: P2)

**Goal**: A month summary on top of the history with previous and next month controls

**Independent Test**: In one month, A three times, B twice, C once, 4 by one partner and 2 by the
other: 6 lock-ins, 3 places, A then B on top, 4–2 split; the previous month shows its own numbers

- [X] T014 [US3] Implement the pure `summarize(rows []summaryRow, partners []auth.Partner) Summary` in internal/history/summary.go per research R5: totals, distinct places, top places, top areas by `area_key` (empty left out, label from the group's latest pick), top tags (one per pick per current tag), ties by folded name, at most 3 each, every partner listed by ID
- [X] T015 [P] [US3] Unit-test T014 in internal/history/summary_test.go with one fixed list covering: totals, a tie ordered by name, the 3-entry cut, "Quận 1"/"quan 1" folded with the latest spelling, a place without an area left out of areas, a partner with 0
- [X] T016 [US3] Implement `MonthSummary(ctx, client, month string, now time.Time) (Summary, error)` (named `MonthSummary` as built, since `Summary` is the type) in internal/history/summary.go: default month from `now` in `UTC+7`; malformed or after the current month → `httpx.FieldErrors{"month": "invalid"}`; load the month's picks with place (name, name_key, area, area_key, tags) and partner; load all partners; `firstMonth` from `min(picked_at)` (null with no picks); `currentMonth`
- [X] T017 [US3] Integration-test T016 in internal/history/history_test.go: a pick at 23:30 `UTC+7` on the last day of a month and one at 00:30 on the first day of the next land in their own months; `firstMonth` is the oldest pick's month; a future month is a field error
- [X] T018 [US3] Add `pickSummary` (reads `month`) to internal/api/history.go and register `GET /api/picks/summary` in internal/api/router.go
- [X] T019 [US3] Create components/history/month-summary.tsx: "Tháng M/YYYY", "N lần chốt · M quán", the three top lists with counts (each hidden when empty), the partner split in a playful line without winner wording (for example "Anh chốt 4 lần, Em chốt 2 lần"), "Tháng này chưa chốt quán nào" when `total = 0`, and previous/next buttons disabled at `firstMonth` and `currentMonth` (FR-010 to FR-014)
- [X] T020 [US3] Put the summary at the top of app/(app)/history/page.tsx with the selected month in component state, default the current month

**Checkpoint**: quickstart scenarios 6 and 7 pass

---

## Phase 6: User Story 4 - Fix a wrong lock-in (Priority: P3)

**Goal**: Either partner deletes any lock-in after confirming, and it stops counting everywhere

**Independent Test**: Lock in A then B on the same day, delete B: B is gone, A is today's pick
again, the month count drops by one, on both phones

- [X] T021 [US4] Implement `Delete(ctx, client, rawID string) error` in internal/history/delete.go: not a UUID or no row deleted → `httpx.ErrNotFound` (research R6)
- [X] T022 [US4] Integration-test T021 in internal/history/history_test.go: after deleting the later of two picks today, `picker.Today` returns the earlier one; deleting the same ID again returns `httpx.ErrNotFound`
- [X] T023 [US4] Add `deletePick` to internal/api/history.go returning `204`, and register `DELETE /api/picks/{id}` in internal/api/router.go
- [X] T024 [US4] Add "Xóa lần chốt này" to components/history/history-entry.tsx with a `Dialog` confirmation ("Xoá rồi không lấy lại được"); on success toast and invalidate `queryKeys.history`, the `["picks", "summary"]` prefix, the `["places"]` prefix (today's pick, "Nhớ quán cũ") and `queryKeys.place(placeId)`; on `404` toast "Lần chốt này đã bị xoá rồi" and invalidate the same keys (FR-015, FR-016)

**Checkpoint**: quickstart scenarios 8 and 9 pass

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T025 Write e2e/history.spec.ts: sign in, create a uniquely named place, lock it in from the picker with filters limited to it (as in e2e/picker.spec.ts), open "Lịch sử", expect the entry under "Hôm nay", delete it through the dialog, expect it gone; do not assert "Chốt cuối" (research R8)
- [X] T026 Run `pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm exec next build` (still 3 dynamic functions) and `pnpm test:e2e`
- [ ] T027 Run quickstart.md manual scenarios against the local dev database; delete any rows added for it afterwards
- [X] T028 [P] Update README.md: mention the history and monthly summary in the intro and add 005 to the specs line

---

## Dependencies & Execution Order

- **Setup (Phase 1)** → **Foundational (Phase 2)** → user stories.
- **US1** needs T002 and T003. **US2** extends US1's files (T004, T008), so it follows US1.
- **US3** needs T002 and T003 and the page from T009.
- **US4** needs the entry component from T008 and T013.
- Within US1: T004 before T005 and T006; T006 and T007 before T009; T008 before T009.
- Within US3: T014 before T015 and T016; T016 before T017 and T018; T018 and T019 before T020.

## Parallel Example: Foundational and User Story 1

```bash
Task: "Create lib/history.ts types and query keys"
Task: "Add groupByDay to lib/history.ts"
Task: "Add a Lịch sử link to app/(app)/page.tsx"
Task: "Add a Lịch sử button on app/(app)/pick/page.tsx"
```

## Implementation Strategy

### MVP First

1. Phase 1 and Phase 2
2. Phase 3 US1 and Phase 4 US2 (both P1): the timeline with markers
3. Stop and check quickstart scenarios 1–5

### Incremental Delivery

1. US1 + US2 → deploy
2. US3 (summary) → deploy
3. US4 (delete) → deploy

## Notes

- [P] tasks touch different files and do not depend on unfinished tasks
- No migration: if `go run ./cmd/migrate diff` produces a file, something changed the schema by
  mistake
- Backdated rows are for the local dev database only, never production
- Commit only when the owner asks; run tests before every push and pull request
