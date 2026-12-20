# Research: "Lâu rồi chưa ăn"

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

No new library or service is needed; every decision below reuses what features 001 and 002 already
ship (ent, the `picks` table, the weighted choice in `internal/picker`).

## R1. How a gap is measured

**Decision**: A place's gap is the number of calendar days in `UTC+7` between the date of its
reference time and today's date: `days = dateVN(now) - dateVN(ref)`. The reference time is the
latest `picked_at` of the place, by either partner; when the place has no pick, it is the place's
`created_at`. A place is **long unpicked** when its status is `been_there`, it is not removed and
`days > 30`.

**Rationale**: FR-001 to FR-003. Calendar days match how the couple talks ("45 ngày") and how
feature 002 decides "today". A pick at 23:30 and one at 00:30 the next morning are one day apart,
which is what the label should say. The fixed `UTC+7` zone already exists in `internal/picker`
(no tzdata dependency); it moves to `internal/places` so both packages share it.

**Alternatives considered**:

- Rolling 30 × 24 hours, like the 7-day window of feature 002: the label would show a day count
  that disagrees with the calendar around midnight. The 7-day window stays rolling: it is never
  shown as a number, and changing it is out of scope.
- Counting from when the place was marked "been there": the app does not record it (spec
  Assumptions), and adding a column would still leave every existing place without a value.

## R2. Weights

**Decision**: Three weights in `internal/picker/choose.go`:

| Candidate | Weight |
|---|---|
| Locked in within the last 7 × 24 hours (feature 002) | 1 |
| Long unpicked (R1) | 4 |
| Any other eligible place | 2 |

`Candidate` gains `LongUnpicked bool` next to `Recent bool`. The two cannot both be true (a pick in
the last 7 days means a gap of at most 8 days), but `Recent` is checked first so the order is
explicit.

**Rationale**: FR-005 to FR-007 and the spec's "1 / 2 / 4". Integers keep the existing
`r.IntN(total)` draw and its seeded tests.

**Alternatives considered**: a float weight per candidate. No gain for three fixed levels.

## R3. Reading the last pick of many places

**Decision**: One grouped query per request:
`SELECT place_id, max(picked_at) FROM picks WHERE place_id IN (...) GROUP BY place_id`
through ent's `GroupBy(pick.FieldPlaceID).Aggregate(ent.Max(pick.FieldPickedAt))`. The result
replaces `recentPlaceIDs` in the picker: a place is recent when its last pick is after
`now - 7 days`, and its gap comes from the same value. The existing index on
`(place_id, picked_at)` serves it.

**Rationale**: SC-003 (under 1 second for several hundred places) and one source for both the
7-day and the 30-day rule. At ~500 places and a few picks a day the table stays small; no column
or cache is needed (FR-004: always derived).

**Alternatives considered**:

- A `last_picked_at` column on `places`, updated on every lock-in: a second copy of the truth
  that must be kept in step with `picks`, for no measurable gain at this size.
- Eager-loading `picks` per place: ent's eager-load limit applies to the whole query, not per
  place, so it would load every pick.

## R4. Where the rule lives and how the client sees it

**Decision**: `internal/places/gap.go` holds the zone, `DaysSince(ref, now)` and
`LongUnpicked(status, lastPick, createdAt, now)`. The place object gains one field,
`longUnpicked`, filled wherever `lastPick` is filled (single-place responses) and in the
"Nhớ quán cũ" list:

```json
"longUnpicked": {"days": 45, "neverPicked": false}
```

It is `null` when the place is not long unpicked. For a place never locked in, `days` counts from
the date it was added and `neverPicked` is `true`.

**Rationale**: the suggestion comes back through `places.Get`, and after a page reload the picker
reloads it through `GET /api/places/{id}` (feature 002). Putting the field on the place object
keeps the label (FR-009) correct on both paths with no rule in TypeScript. `internal/picker`
already depends on `internal/places`, never the other way round.

**Alternatives considered**:

- A `longUnpicked` field on the suggest response only: lost on page reload.
- Computing the label in the browser from `lastPick`, `createdAt` and `status`: duplicates R1 in
  TypeScript, including the `UTC+7` calendar rule.

## R5. The "Nhớ quán cũ" list

**Decision**: `GET /api/places/missed` returns `{"items": [<place>]}`. The server loads every
`been_there` place that is not removed (with its tags), runs the R3 query for their IDs, keeps the
long-unpicked ones and sorts them by `days` descending, then by `name_key` ascending, then by ID.
No paging.

**Rationale**: FR-010, FR-011, FR-019. Same shape as `GET /api/places/removed`. Sorting in Go
after the gap is known is simpler than expressing R1 in SQL, and the whole list is at most a few
hundred rows. Ordering is deterministic, so both partners see the same order.

**Alternatives considered**: a `missed=true` filter on `GET /api/places`. That list is ordered by
newest first and has no gap; mixing the two orders would complicate the list code for one screen.

## R6. Locking in from the list

**Decision**: The list's "Chốt quán này" calls the existing `POST /api/picks`. On `201` the client
shows a toast, invalidates the "Nhớ quán cũ" list and today's pick, and stays on the list. On `404`
or `409` it shows "Quán này vừa bị xoá hoặc bị chê" and refetches the list.

**Rationale**: FR-015 and FR-017 ask for a lock-in identical to the picker's, which `picker.Lock`
already enforces (not removed, not blacklisted, partner and time recorded). No new endpoint.

## R7. Screen and entry points

**Decision**: New client page `app/(app)/missed/page.tsx`, next to `/removed`. Entry points: a
"Nhớ quán cũ" button on the picker screen and a link on the places list, next to the existing
"removed" link. The page is static; the Vercel function count stays at 3.

**Rationale**: FR-013 (one tap), FR-020 (one column, buttons at least 44 px high, as on the other
screens).

## R8. Tests

**Decision**:

- Unit, `internal/places/gap_test.go`: the R1 boundaries as one table (exactly 30 days is not
  long, 31 is; a pick at 23:30 `UTC+7` counts as the previous day; never picked counts from
  `created_at`; `want_to_try` and `blacklisted` are never long unpicked).
- Unit, `internal/picker/choose_test.go`: the seeded statistical test extended to the three
  weights, with the SC-001 ranges (10 places, 2 long unpicked, 1,000 draws).
- Integration, `internal/picker/picker_test.go`: a long-unpicked case next to the existing
  `TestRecentPicksAreSuggestedLessOften`, feeding a recent, a long-unpicked and a normal place
  through `Suggest` and checking the ratios (about 0.5 and 2 against the normal place). This
  guards the rewiring of `Suggest` from `recentPlaceIDs` to `LastPicks`, which the two unit tests
  do not reach.
- Integration, `internal/places`: the "Nhớ quán cũ" list from the US2 independent test (who is in,
  who is out, the order).
- No new e2e test: it would need picks backdated by more than 30 days, which the UI cannot create.
  The quickstart covers the screen with backdated rows in the local database.

**Rationale**: Constitution V. The tests cover the rule and the weighting, which are the only new
logic; locking in reuses the tested `picker.Lock`.
