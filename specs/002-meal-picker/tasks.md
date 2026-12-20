---

description: "Task list for 002-meal-picker"
---

# Tasks: "Hôm nay ăn gì?" Picker

**Input**: Design documents from `/specs/002-meal-picker/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md)

**Tests**: Included where Constitution V requires them: unit tests for the weighted choice and
integration tests against the local Postgres for the pool, lock-in and day boundary; one
Playwright flow. No tests for the reused status and blacklist endpoints. Every test uses
`// Arrange`, `// Act`, `// Assert` comments.

**Organization**: Tasks are grouped by user story so each story can be implemented and checked on
its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Paths are relative to the repository root (single Next.js project, Go module at the root)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Nothing to install; the feature reuses every dependency of feature 001. Phase kept
empty on purpose.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The `picks` table and the shared filter predicates every story uses

- [X] T001 Add the Pick schema in ent/schema/pick.go with data-model.md `Pick.id`, `Pick.place_id`, `Pick.picked_by`, `Pick.picked_at` (all immutable, UUID v7 id via `newID`) and indexes on `picked_at` and `(place_id, picked_at)`
- [X] T002 Add the `picks` edges to ent/schema/place.go and ent/schema/partner.go, then run `go generate ./ent` and commit the generated client under ent/
- [X] T003 Generate the migration with `go run ./cmd/migrate diff add_picks` into ent/migrate/migrations/ and apply it locally with `go run ./cmd/migrate up`
- [X] T004 Extract the predicate building of `List` into `filterPredicates(f Filter) []predicate.Place` in internal/places/list.go without changing behaviour; `pnpm go:test` stays green
- [X] T005 Add `EligibleIDs(ctx, client, f Filter, exclude []uuid.UUID) (pool, remaining []uuid.UUID, err error)` in internal/places/list.go per data-model.md "Eligible pool": not removed, never blacklisted (even if `f.Statuses` is empty), filters applied, `remaining` excludes `exclude`
- [X] T006 [P] Add the `SuggestResult` type in lib/places.ts, per contracts/api.md (`Pick` and `lastPick` types move to T028 with US4)

**Checkpoint**: migration applied, list tests green, client types ready

---

## Phase 3: User Story 1 - Let the app pick for us (Priority: P1) 🎯 MVP

**Goal**: One tap shows one random eligible place with its details and Maps link

**Independent Test**: With 10 places, 2 blacklisted and 1 removed, pick 50 times; every
suggestion is one of the 7 eligible places and more than one distinct place appears

### Tests for User Story 1

- [X] T007 [P] [US1] Unit-test the weighted choice in internal/picker/choose_test.go with a seeded `rand.New(rand.NewPCG(1, 2))`: empty input returns not ok; 10 places without recent picks each land in 5–15% of 10,000 draws (SC-003); a recent place is drawn at most half as often as the others (SC-004); all-recent input stays uniform
- [X] T008 [P] [US1] Integration-test `Suggest` in internal/picker/picker_test.go with `dbtest.New`: blacklisted and removed places are never returned over 200 calls; empty list returns `place: nil, poolSize: 0`

### Implementation for User Story 1

- [X] T009 [US1] Implement `Candidate{ID, Recent}` and `Choose(cands []Candidate, r *rand.Rand) (uuid.UUID, bool)` with weights 2 / 1 per research.md R2 in internal/picker/choose.go
- [X] T010 [US1] Implement `Suggest(ctx, client, in SuggestInput, r *rand.Rand) (SuggestResult, error)` in internal/picker/picker.go: `places.EligibleIDs`, recent set from picks with data-model.md `Pick.picked_at` within the last 7 days, `Choose`, then `places.Get` for the chosen ID; result `{Place *places.Place, PoolSize, Remaining}` per contracts/api.md
- [X] T011 [US1] Add `POST /api/picker/suggest` in internal/api/picker.go and register it in internal/api/router.go: strict JSON body, `filters` converted to `url.Values` and parsed with `places.ParseFilter` (reject status `blacklisted`, `q`, `includeBlacklisted`), `exclude` at most 500 valid UUIDs else `422`, `Cache-Control: no-store`, production random source `rand.New(rand.NewPCG(rand.Uint64(), rand.Uint64()))`
- [X] T012 [US1] Call `POST /api/picker/suggest` through the generic `api()` client in lib/api.ts, as every other page does
- [X] T013 [P] [US1] Build `SuggestionCard` (name linking to the detail view, dishes, area, price label, tags, Maps button) in components/picker/suggestion-card.tsx
- [X] T014 [US1] Build the picker page in app/(app)/pick/page.tsx: suggest on open, loading state, empty state "Chưa có quán nào" with a link to /places/new when `poolSize` is 0
- [X] T015 [US1] Add the "Hôm nay ăn gì?" button linking to /pick in the list header of app/(app)/page.tsx

**Checkpoint**: tapping the button shows a random eligible place

---

## Phase 4: User Story 2 - Not this one, pick again (Priority: P1)

**Goal**: Either partner skips, the skip records who, undo works, an exhausted round can restart

**Independent Test**: With 5 eligible places, skip 4 times and see 5 different places, then see
"đã bỏ qua hết" with a way to start over; undo brings back the previous place

### Tests for User Story 2

- [X] T016 [US2] Integration-test `exclude` in internal/picker/picker_test.go: excluded IDs are never returned; excluding every eligible place returns `place: nil` with `poolSize > 0` and `remaining: 0`

### Implementation for User Story 2

- [X] T017 [US2] Implement the device round in lib/picker-round.ts per data-model.md "Pick round" (`day`, `filtersKey`, `history[{placeId, skippedBy}]`, `currentId`) under key `wuw.picker.round`: load, skip (pushes current with the signed-in partner), undo (pops), reset, and a new round when the local date changes
- [X] T018 [US2] Wire the round into app/(app)/pick/page.tsx: "Đổi quán khác" sends `exclude` = history + current, "Quay lại" restores the previous place without a request, exhausted state with "Chọn lại từ đầu", single-place message "Không còn quán nào khác"; on reload fetch `currentId` with `GET /api/places/{id}` and suggest again on `404` or a blacklisted place
- [X] T019 [P] [US2] Build `SkipList` showing each skipped place with the partner who skipped it in components/picker/skip-list.tsx

**Checkpoint**: US1 + US2 make the picker usable; deploy and try it on a phone

---

## Phase 5: User Story 3 - Narrow down before picking (Priority: P2)

**Goal**: Status, tag, area and price filters for the picker, remembered on the device

**Independent Test**: Set an area and pick 30 times; every place is in that area. Reopen the
picker; the area is still set

### Tests for User Story 3

- [X] T020 [US3] Integration-test filters in internal/picker/picker_test.go: area matched on the folded form, all selected tags required, price bands and status `been_there` respected, filters matching nothing return `poolSize: 0`

### Implementation for User Story 3

- [X] T021 [US3] Split the filter sheet (status, tags, area, price) out of components/places/filters.tsx into components/places/filter-sheet.tsx so it can be used without the search box and without "Hiện cả quán đã chê"; the list page keeps the same behaviour
- [X] T022 [US3] Add filter persistence under `wuw.picker.filters` and a `filtersKey` change that resets the round in lib/picker-round.ts
- [X] T023 [US3] Add the filter button, active filter count and "Không có quán nào khớp" with "Bỏ lọc" to app/(app)/pick/page.tsx

**Checkpoint**: filtered picks respect every filter; list filters still work (run the e2e smoke test)

---

## Phase 6: User Story 4 - Lock it in (Priority: P2)

**Goal**: Lock in a suggestion, show today's pick to both partners, lower its chance for 7 days,
mark it "been there", show the last pick on the detail view

**Independent Test**: Lock in place A; partner 2 sees it as today's pick. Over 50 picks with A and
4 others, A comes up noticeably less often. "Đã ăn rồi" sets A to "been there"

### Tests for User Story 4

- [X] T024 [US4] Integration-test `Lock` and `Today` in internal/picker/picker_test.go: locking a blacklisted place fails with conflict and a removed place with not found; two picks on one day return the later; a pick at 23:59 UTC+7 yesterday is not today's pick while one at 00:00 today is; today's pick of a since-removed place is `nil`; a pick within 7 days marks the place recent for `Suggest`

### Implementation for User Story 4

- [X] T025 [US4] Implement `Lock(ctx, client, partner, placeID)` and `Today(ctx, client, now time.Time)` in internal/picker/picker.go with the fixed `UTC+7` zone per research.md R6; `Lock` stores data-model.md `Pick.place_id`, `Pick.picked_by`, `Pick.picked_at` after checking the place is not removed (`404`) and not blacklisted (`409`) under a row lock
- [X] T026 [US4] Add `POST /api/picks` and `GET /api/picks/today` in internal/api/picker.go and register them in internal/api/router.go per contracts/api.md
- [X] T027 [US4] Load the latest pick with its partner in `withEdges` and expose `lastPick` on the place object in internal/places/places.go
- [X] T028 [US4] Add the `Pick` type and `lastPick` on `Place` in lib/places.ts and the `picks.today` key in lib/query-keys.ts
- [X] T029 [US4] Add "Chốt quán này", the today's pick banner (place, who, when) with "Đã ăn rồi" for a "want to try" place, and "Chê" with the blacklist dialog treated as a skip, to app/(app)/pick/page.tsx; invalidate `picks.today` and place queries after each action
- [X] T030 [P] [US4] Show "Chọn lần cuối: <time> bởi <partner>" when `lastPick` is set in app/(app)/places/[id]/page.tsx

**Checkpoint**: full picker loop works for both partners

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T031 Add e2e/picker.spec.ts: sign in, add two places, open the picker, skip once, undo, lock in, and see today's pick
- [X] T032 [P] Update README.md with the picker and the new migration step
- [X] T033 Run `pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec next build`, `pnpm test:e2e`, then the manual scenarios in specs/002-meal-picker/quickstart.md on a phone viewport
- [X] T034 Deploy check: the migration runs on the Neon preview branch, the function count stays at 3, and scenarios 1, 3 and 8 of quickstart.md pass on a real phone (checked without signing in: production serves `/pick`, the new endpoints answer `401` instead of `404`, and the build runs `cmd/migrate up` before `next build`, so a live build means the `picks` migration ran; the phone scenarios were skipped by the owner)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Foundational (Phase 2)**: blocks every story
- **US1 (Phase 3)**: after Foundational
- **US2 (Phase 4)**: after US1 (needs the picker page and suggest endpoint)
- **US3 (Phase 5)** and **US4 (Phase 6)**: after US2 (both build on the round); independent of each other, but both edit app/(app)/pick/page.tsx and lib/picker-round.ts, so do them one after the other
- **Polish (Phase 7)**: after the stories you intend to ship

### Within Each User Story

- Tests are written first and fail before the implementation
- Pure functions before services, services before handlers, handlers before pages

### Parallel Opportunities

- Foundational: T006 alongside T001–T005
- US1: T007, T008 and T013 together; T009 before T010
- US2: T019 alongside T017
- US4: T030 alongside T028–T029 once T027 is done
- Polish: T032 alongside T031

---

## Parallel Example: User Story 1

```bash
Task: "Unit-test the weighted choice in internal/picker/choose_test.go"
Task: "Integration-test Suggest in internal/picker/picker_test.go"
Task: "Build SuggestionCard in components/picker/suggestion-card.tsx"
```

## Parallel Example: User Story 4

```bash
Task: "Show the last pick in app/(app)/places/[id]/page.tsx"
Task: "Add lockPick and todayPick to lib/api.ts"
```

---

## Implementation Strategy

### MVP First

1. Phase 2 Foundational
2. Phase 3 US1 and Phase 4 US2 (both P1): a picker you can say "no" to
3. Deploy and use it for a few meals

### Incremental Delivery

1. US1 + US2 → deploy
2. US3 (filters) → deploy
3. US4 (lock in, today's pick, last pick) → deploy
4. Polish → final deploy check

---

## Notes

- [P] tasks touch different files and do not depend on unfinished tasks
- Every constrained field is cited as data-model.md `Entity.field`; data-model.md stays the
  source of truth
- Commit only when the owner asks; run tests before every push and pull request
