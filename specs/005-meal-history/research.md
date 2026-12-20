# Research: Meal History

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

No new library, service or table. The feature reads the `picks` table (feature 002) with its
places, partners and tags, and deletes picks. Everything else is derived per request.

## R1. Where the code lives

**Decision**: A new feature package `internal/history` with `Timeline`, `Summary` and `Delete`. It
reads the ent client directly and uses `places.Vietnam` (feature 004) for days and months. It does
not depend on `internal/picker`; the picker does not depend on it.

**Rationale**: Constitution II asks for one package per feature. Today's pick, `lastPick`, the
7-day weighting and "Nhớ quán cũ" are all derived from `picks` at read time, so deleting a row is
enough for FR-016; no other package needs a change.

**Alternatives considered**: putting it in `internal/picker`. The picker chooses and locks in;
history reads and corrects. Keeping them apart keeps both small.

## R2. Timeline paging

**Decision**: Keyset paging, newest first, ordered by `(picked_at DESC, id DESC)`, 30 entries a
page (FR-005). The server reads 31 rows to know whether there is a next page and returns an opaque
`next` cursor: base64url of `<picked_at RFC3339Nano>|<id>`. The next request sends it as
`?before=`; the server decodes it, rejects anything malformed with `422`, and filters
`picked_at < t OR (picked_at = t AND id < id)`. The existing `picks(picked_at)` index serves it.

**Rationale**: Offsets shift when a partner locks in or deletes while the other scrolls; a keyset
cursor does not skip or repeat entries (SC-002). Encoding the time in the cursor means a deleted
pick does not break the next page.

**Alternatives considered**: `?before=<pick id>` looked up on the server: fails when that pick was
just deleted. Offset paging: duplicates and gaps under concurrent changes.

## R3. The day's pick ("Chốt cuối")

**Decision**: The server adds `day` (`YYYY-MM-DD` in `UTC+7`) to every entry and `today` to the
response; the client groups entries by `day` and labels "Hôm nay" and "Hôm qua" by comparing with
`today`, so no time zone rule lives in TypeScript and the phone's zone does not matter. Within a
day, the client marks as "Chốt cuối" the first entry, in timeline order, whose place is not
removed: the same rule as `GET /api/picks/today` (feature 002).

**Rationale**: FR-002, FR-004 and the spec's "matching today's pick in feature 002".
`useInfiniteQuery` keeps every loaded page and pages arrive newest first, so the latest entries of
any day are always loaded before older ones: grouping over all loaded pages is correct at page
boundaries with no extra query. The only case where the mark appears late is a day whose latest
entries are all removed places and whose next entry is on a page not yet loaded; it shows once
that page loads.

**Alternatives considered**:

- A server-side `dayPick` flag from an extra query per page: only needed to cover that late-mark
  case; not worth a query.
- "Latest entry of the day" regardless of removal (FR-004 read literally): would mark an entry
  that today's pick skips, so the history and the picker would disagree.

## R4. Entries for changed places

**Decision**: Each entry carries a small place view, not the full place object:
`{id, name, area, status, removed, restorable}`, with the current values (spec Assumptions).
`removed` is `removed_at IS NOT NULL`; `restorable` is `removed_at > now - 30 days`
(`places.RestoreWindow`). The client links a non-removed entry to `/places/{id}`, a restorable one
to `/removed`, and leaves the rest without a link (FR-006, FR-008). Blacklisted places show
"Đã chê" and still link to their detail view (US2 scenario 1).

**Rationale**: Places are never hard-deleted (removal is a timestamp and nothing purges rows), so
every pick still has its place. The full place object would load creator, updater, blacklist and
tag edges for 30 rows the timeline does not show.

## R5. Monthly summary

**Decision**: `GET /api/picks/summary?month=YYYY-MM` (default: the current month in `UTC+7`).
The server loads the month's picks with their place (area, area key, name key, tags) and partner,
then a pure function `summarize` computes:

| Field | Rule |
|---|---|
| `total` | number of picks |
| `places` | number of distinct places |
| `topPlaces` | count per place, current name |
| `topAreas` | count per `area_key`, places without an area left out; shown with the area spelling of the group's most recent pick in the month |
| `topTags` | each pick counts once for every current tag of its place |
| `partners` | count per partner, both partners always listed, ordered by partner ID |

Top lists: highest count first, ties ordered by folded name, at most 3 entries (FR-012, edge
cases). Two extra values bound the month controls: `firstMonth` (month of the oldest pick, from
`min(picked_at)`) and `currentMonth`. A month after the current one is `422`.

**Rationale**: A month holds a few dozen picks, so aggregating in Go is simpler than SQL and makes
the ranking rules unit-testable without a database (SC-003). `area_key` is the same fold the
places list uses for the area filter (feature 001).

**Alternatives considered**: SQL `GROUP BY` per list: four queries, and ties, folding and the
"most recent spelling" rule are awkward in SQL.

## R6. Deleting a lock-in

**Decision**: `DELETE /api/picks/{id}` hard-deletes the row: `204`, or `404` when the ID is not a
UUID or no such pick exists (a second deletion, edge case). No record of who deleted it (spec
Assumptions). The client confirms with the existing `Dialog` component, saying it cannot be undone
(FR-015), then invalidates the history, the summary, today's pick, the place and "Nhớ quán cũ".

**Rationale**: FR-016 follows from R1: every place that shows pick data reads it live.

Confirmed by the owner on 2026-12-20 (spec Clarifications).

**Constitution note**: Principle I asks that ratings, vetoes and comments record who gave them. A
lock-in is none of these, and the spec deliberately keeps no deletion record. Lock-ins themselves
keep recording who made them.

## R7. Screen and entry points

**Decision**: New client page `app/(app)/history/page.tsx`: month summary on top, then the
timeline with TanStack Query's `useInfiniteQuery` and an `IntersectionObserver` sentinel that loads
the next page. Day headers "Hôm nay", "Hôm qua", or weekday and date (`vi-VN`, `UTC+7`).
Entry points: "Lịch sử" in the places list's nav (next to "Nhớ quán cũ") and a button on the
picker screen. The page is static; the Vercel function count stays at 3.

**Rationale**: FR-002, FR-005, FR-018. `useInfiniteQuery` ships with TanStack Query 5 already in
the project; no new dependency.

## R8. Tests

**Decision**:

- Unit, `internal/history/summary_test.go`: `summarize` on a fixed list of picks: totals, distinct
  places, ties sharing a rank and ordered by name, at most 3 entries, areas folded with the latest
  spelling, a place without an area left out of areas, a partner with 0 lock-ins listed.
- Integration, `internal/history/history_test.go`:
  - Timeline: 35 picks over several days, including a blacklisted and a removed place; two pages
    of 30 and 5 with no gap or repeat; `day` follows `UTC+7` for picks at 23:30 and 00:30;
    `restorable` false past 30 days.
  - Summary month bounds: a pick at 23:30 and one at 00:30 `UTC+7` on the last and first day of a
    month land in the right months.
  - Delete: the pick is gone, today's pick falls back to the previous one, a second delete is
    `httpx.ErrNotFound`.
- E2e, `e2e/history.spec.ts`: lock in a uniquely named place from the picker, open "Lịch sử",
  see it under "Hôm nay", delete it and see it gone. It does not assert "Chốt cuối": other e2e
  tests lock in places in the same database on the same day.

**Rationale**: Constitution V: the ranking, the paging and the day boundary are the new logic and
where mistakes hide; the e2e test covers the one flow that crosses the UI, API and database.
