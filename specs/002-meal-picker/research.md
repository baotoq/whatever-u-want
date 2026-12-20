# Research: "Hôm nay ăn gì?" Picker

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

No new dependency is needed. Every decision below reuses what feature 001 already ships.

## R1. Where the random choice happens

- **Decision**: the server picks. `POST /api/picker/suggest` takes the filters and the place IDs
  to exclude, builds the eligible pool in Postgres, weights it and returns one place.
- **Rationale**: the pool rules (not blacklisted, not removed, filters, recent lock-ins) already
  live in `internal/places` and in the database. Picking on the server keeps them in one place,
  sends one place instead of the whole list, and lets the weighting have unit tests in Go
  (Constitution V names "picker randomness constraints").
- **Alternatives considered**: fetch the filtered list and pick in the browser. It is simpler for
  rounds, but duplicates the eligibility and weighting rules in TypeScript and downloads up to 500
  places per pick.

## R2. Weighting recent lock-ins

- **Decision**: integer weights. A place locked in within the last 7 days has weight 1, every other
  eligible place weight 2. Draw with `math/rand/v2` over the sum of weights. The chooser is a pure
  function taking a `*rand.Rand`, so tests can seed it.
- **Rationale**: gives exactly "half as likely" (SC-004), keeps recent places eligible (FR-004) and
  needs no floating point. When every place is recent, all weights are 1 and picking stays uniform.
- **Alternatives considered**: excluding recent places (breaks FR-004 and the edge case where all
  places are recent); decay by days since the pick (tunable later, more to explain now).

## R3. Rounds and skips live on the device

- **Decision**: the round (day, filters, current place, skip history with who skipped) is kept in
  `localStorage`. Each suggest call sends the IDs shown so far in the round as `exclude`. Undo
  pops the last entry on the device; no server call is needed.
- **Rationale**: the spec keeps skips on the device and not shared (Assumptions). No table, no
  cleanup, and a reload keeps the round (edge case). The round resets when the local date or the
  filters change.
- **Alternatives considered**: a `pick_rounds` table. It would make skips shared and durable,
  which the spec does not ask for, and needs a cleanup rule.

## R4. Request shape for suggest

- **Decision**: `POST` with a JSON body: `filters` (`status`, `tags`, `area`, `price`) and
  `exclude` (at most 500 UUIDs). The handler converts `filters` to `url.Values` and reuses
  `places.ParseFilter`, so validation and matching are identical to `GET /api/places` (FR-012).
  `status` accepts only `want_to_try` and `been_there`; `q` and `includeBlacklisted` are not
  accepted.
- **Rationale**: 500 UUIDs do not fit safely in a query string, and a suggestion must never be
  cached.
- **Alternatives considered**: `GET` with repeated `exclude` (URL length limits); a separate
  JSON filter parser (two validation paths that could drift).

## R5. Reusing the list predicates

- **Decision**: extract the predicate building from `places.List` into `places.filterPredicates(f)`
  and add `places.EligibleIDs(ctx, client, f, exclude)`, which returns only IDs. The picker loads
  full place data only for the chosen ID through `places.Get`.
- **Rationale**: one source of truth for filter rules; the pool query reads IDs, not edges.

## R6. "Today" and the 7-day window

- **Decision**: a fixed `UTC+7` zone (`time.FixedZone("ICT", 7*3600)`). "Today" is
  `[00:00, 24:00)` in that zone; "recent" is `picked_at > now - 7×24h`.
- **Rationale**: Vietnam has no daylight saving time, and a fixed zone needs no tzdata in the
  Vercel Go runtime.
- **Alternatives considered**: `time.LoadLocation("Asia/Ho_Chi_Minh")` (needs tzdata embedded);
  the browser's time zone (the two phones could disagree).

## R7. Lock-in storage

- **Decision**: a new `picks` table (UUID v7 id, place, partner, time), append-only. Today's pick
  is the latest row of today; a place's "last picked" is its latest row. Locking in a blacklisted
  or removed place returns `409`/`404`.
- **Rationale**: keeps the full history (edge case: two lock-ins on one day) and feeds the
  weighting with one indexed query.

## R8. Actions on the suggestion

- **Decision**: "Đã ăn rồi" calls the existing `PUT /api/places/{id}/status`, and "Chê" calls the
  existing `POST /api/places/{id}/blacklist`; the client then treats the place as skipped.
- **Rationale**: FR-011 and FR-016 require the same rules as the detail view; reusing the
  endpoints guarantees it.
