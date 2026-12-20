---

description: "Task list for 004-long-time-no-see"
---

# Tasks: "Lâu rồi chưa ăn"

**Input**: Design documents from `/specs/004-long-time-no-see/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md)

**Tests**: Included where Constitution V requires them (research R8): a unit table for the gap
rule, the seeded statistical test for the three weights, an integration test of `Suggest` with
all three weights, and an integration test of the "Nhớ quán cũ" list. No new e2e test. Every test
uses `// Arrange`, `// Act`, `// Assert` comments.

**Organization**: Tasks are grouped by user story so each story can be implemented and checked on
its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US3)
- Paths are relative to the repository root (single Next.js project, Go module at the root)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Nothing to install and no migration (data-model.md); the branch is already rebased on
`main` with feature 003

- [X] T001 Confirm the local dev database is at the latest migration with `go run ./cmd/migrate up` (no change expected)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The gap rule and the `longUnpicked` field that every story reads

- [X] T002 Create internal/places/gap.go (research R1, R3): move the fixed `UTC+7` zone from internal/picker/picker.go into it as an exported value; add `DaysSince(ref, now time.Time) int` comparing calendar dates in `UTC+7`; add `type Gap struct { Days int `json:"days"`; NeverPicked bool `json:"neverPicked"` }` and `LongUnpicked(status place.Status, lastPick *time.Time, createdAt, now time.Time) *Gap` returning a gap only for `been_there` with `days > 30`; add `LastPicks(ctx, client, ids []uuid.UUID) (map[uuid.UUID]time.Time, error)` running one grouped `max(picked_at)` query per data-model.md "Derived: gap"
- [X] T003 [P] Unit-test T002 in internal/places/gap_test.go as one table: last pick exactly 30 calendar days ago is not long unpicked, 31 is; a pick at 23:30 `UTC+7` counts as that calendar day (not the next); never picked counts from `createdAt` (31 days → gap with `NeverPicked`, 10 days → nil); `want_to_try` and `blacklisted` with an old pick → nil
- [X] T004 Switch internal/picker/picker.go `Today` to the zone from internal/places and delete the local `vietnam` value
- [X] T005 Add `LongUnpicked *Gap `json:"longUnpicked"`` to `Place` in internal/places/places.go and fill it in the single-place path (`get`, which has `now` and the last pick already loaded), per contracts/api.md "Change to the place object"; list responses keep it `nil`
- [X] T006 [P] Add `longUnpicked: { days: number; neverPicked: boolean } | null` to the `Place` type in lib/places.ts

**Checkpoint**: `pnpm go:test` green; `GET /api/places/{id}` of an old "đã ăn" place shows `longUnpicked`

---

## Phase 3: User Story 1 - Bring back old favourites in the picker (Priority: P1) 🎯 MVP

**Goal**: Long-unpicked places are twice as likely as normal ones and carry the
"Lâu rồi chưa ăn" label

**Independent Test**: 10 eligible places, 2 "đã ăn" last locked in 40 days ago, 1,000 picks: each
of the 2 comes up about twice as often as each other place, and its suggestion has the label

- [X] T007 [US1] Add `LongUnpicked bool` to `Candidate` and `longUnpickedWeight = 4` in internal/picker/choose.go; `weight` checks `Recent` first, then `LongUnpicked` (research R2)
- [X] T008 [P] [US1] Extend internal/picker/choose_test.go with the SC-001 case: seeded `rand.NewPCG`, 10 candidates with 2 long unpicked, 1,000 draws; each long-unpicked place 13–21%, each other 5–11%
- [X] T009 [US1] Make `places.EligibleIDs` (renamed `EligiblePlaces`, as built) in internal/places/list.go return `[]Eligible{ID, Status, CreatedAt}` for the pool and the remaining places (select only those columns), and update its callers
- [X] T010 [US1] In internal/picker/picker.go `Suggest`, replace `recentPlaceIDs` with `places.LastPicks`: recent when the last pick is after `now - RecentWindow`, long unpicked when `places.LongUnpicked` returns a gap; delete `recentPlaceIDs`
- [X] T011 [US1] Add a long-unpicked case to internal/picker/picker_test.go next to `TestRecentPicksAreSuggestedLessOften`: a place locked in 6 days ago, a "đã ăn" place locked in 40 days ago and a normal place, 1,000 `Suggest` calls with a seeded source; ratios against the normal place about 0.5 and about 2 (ranges, research R8)
- [X] T012 [P] [US1] Create components/places/long-unpicked.ts with `longUnpickedLabel(gap)`: "Lâu rồi chưa ăn · N ngày", or "Lâu rồi chưa ăn · Chưa chốt lần nào" when `neverPicked`
- [X] T013 [US1] Show the label as a badge in components/picker/suggestion-card.tsx when `place.longUnpicked` is set (FR-009)

**Checkpoint**: picker shows the label and the weighting tests pass (quickstart scenarios 1–4)

---

## Phase 4: User Story 2 - See the "Nhớ quán cũ" list (Priority: P2)

**Goal**: One tap from the picker or the places list opens every long-unpicked place, longest gap
first

**Independent Test**: "đã ăn" places locked in 35, 60, 90 and 10 days ago, a blacklisted place
locked in 100 days ago and a "muốn thử" place: the list shows exactly 90, 60, 35 in that order

- [X] T014 [US2] Create internal/places/missed.go with `Missed(ctx, client, now) ([]Place, error)` per research R5: load `been_there`, not removed places with the same eager loads as `ListRemoved` (tags, creator, updater), call `LastPicks`, keep those where `LongUnpicked` returns a gap, set `LongUnpicked` on each item, sort by `Days` descending, then `name_key`, then ID
- [X] T015 [US2] Integration-test T014 in internal/places/missed_test.go with the US2 independent test data plus a never-picked "đã ăn" place added 45 days ago: exactly the expected places, in order 90, 60, 45, 35
- [X] T016 [US2] Add `listMissed` to internal/api/places.go returning `{"items": [...]}` and register `GET /api/places/missed` in internal/api/router.go before `GET /api/places/{id}` (contracts/api.md)
- [X] T017 [P] [US2] Add `missedPlaces: ["places", "missed"]` (as built) to lib/query-keys.ts
- [X] T018 [US2] Create app/(app)/missed/page.tsx: back link, title "Nhớ quán cũ", one card per place with the name linking to `/places/{id}`, dishes, area, price band, a "Mở Google Maps" button when `mapsUrl` is set and `longUnpickedLabel`; "Chưa có quán nào để nhớ" when the list is empty (FR-012, FR-014, FR-016, FR-020)
- [X] T019 [P] [US2] Add a "Nhớ quán cũ" link on app/(app)/page.tsx next to the removed-places link
- [X] T020 [P] [US2] Add a "Nhớ quán cũ" button on app/(app)/pick/page.tsx

**Checkpoint**: quickstart scenarios 5–7 and 11 pass

---

## Phase 5: User Story 3 - Lock in an old favourite from the list (Priority: P2)

**Goal**: One tap on "Chốt quán này" makes the place today's pick for both partners

**Independent Test**: lock in a place last picked 60 days ago from the list; it is today's pick
for both partners, leaves the list and has the 7-day lower chance

- [X] T021 [US3] Add "Chốt quán này" to each card in app/(app)/missed/page.tsx calling `POST /api/picks` (research R6): on success toast "Đã chốt {name} cho hôm nay" and invalidate `queryKeys.missed` and `queryKeys.todayPick`; on `404` or `409` toast "Quán này vừa bị xoá hoặc bị chê" and invalidate `queryKeys.missed`; disable the button while the request runs

**Checkpoint**: quickstart scenarios 8–10 pass

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T022 Run `pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec tsc --noEmit` and `pnpm exec next build` (still 3 dynamic functions) and `pnpm test:e2e` (existing tests unchanged)
- [ ] T023 Run quickstart.md manual scenarios against the local dev database with backdated rows; restore or delete the backdated rows afterwards
- [X] T024 [P] Update README.md: mention "Nhớ quán cũ" in the intro and add 004 to the specs line

---

## Dependencies & Execution Order

- **Setup (Phase 1)** → **Foundational (Phase 2)** → user stories.
- **US1** needs T002, T005 (label comes from the place object).
- **US2** needs T002, T005, T006, T012 (label text).
- **US3** needs the page from T018.
- Within US1: T007 before T008 and T010; T009 before T010; T010 before T011; T012 before T013.
- Within US2: T014 before T015 and T016; T016 and T017 before T018.

## Parallel Example: Foundational and User Story 1

```bash
Task: "Unit-test the gap rule in internal/places/gap_test.go"
Task: "Add longUnpicked to lib/places.ts"
Task: "Extend internal/picker/choose_test.go with the SC-001 case"
Task: "Create components/places/long-unpicked.ts"
```

## Implementation Strategy

### MVP First

1. Phase 1 and Phase 2
2. Phase 3 US1: weighted picker with the label
3. Stop and check quickstart scenarios 1–4

### Incremental Delivery

1. US1 → deploy (nothing visible until a "đã ăn" place passes 30 days, around mid-January 2027)
2. US2 → deploy
3. US3 → deploy

## Notes

- [P] tasks touch different files and do not depend on unfinished tasks
- No migration: if `go run ./cmd/migrate diff` produces a file, something changed the schema by
  mistake
- Backdated rows are for the local dev database only, never production
- Commit only when the owner asks; run tests before every push and pull request
