# Data Model: "Hôm nay ăn gì?" Picker

**Feature**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

Builds on the model of [feature 001](../001-places-management/data-model.md). One new table;
`place` and `partner` gain an edge each.

## Pick (new, table `picks`)

| Field | Type | Rules |
|---|---|---|
| `id` | UUID v7 | immutable |
| `place_id` | UUID → `places.id` | required, immutable |
| `picked_by` | int → `partners.id` | required, immutable |
| `picked_at` | timestamptz | default now, immutable |

- Append-only: rows are never updated or deleted by the app.
- Index `(picked_at)` for today's pick and the 7-day window; index `(place_id, picked_at)` for a
  place's last pick.
- A pick can only be created for a place that is not removed and not blacklisted (FR-018). Later
  blacklisting or removal does not delete its picks.
- Edges: `place.picks` (one place, many picks), `partner.picks`.

### Derived values

| Value | Definition |
|---|---|
| Today's pick | latest pick with `picked_at` in today's `UTC+7` day, whose place is not removed (FR-015) |
| Last pick of a place | latest pick of that place, shown on the detail view (FR-017) |
| Recent place | a place with a pick where `picked_at > now − 7 days` (FR-004) |

## Eligible pool (query, not stored)

A place is eligible when all hold:

1. `removed_at IS NULL`
2. `status <> 'blacklisted'`
3. it matches every picker filter, with the rules of `GET /api/places` (status, all tags, folded
   area, price bands)
4. its ID is not in the round's `exclude` list

Weight: 1 if it is a recent place, otherwise 2 (research R2).

## Pick round (device only, `localStorage`)

Not stored on the server (research R3). Key `wuw.picker.round`:

| Field | Meaning |
|---|---|
| `day` | local date `YYYY-MM-DD` the round started; a different day starts a new round |
| `filtersKey` | serialised filters; a change starts a new round (FR-006) |
| `history` | places shown before the current one, each with `placeId` and `skippedBy` (partner id and name) (FR-008) |
| `currentId` | the place now shown, or `null` |

Key `wuw.picker.filters` keeps the last filters between visits (FR-013).

### Round transitions

```text
(no round) --open picker--> showing(current)
showing --skip--> showing(next)            history += current, skippedBy = signed-in partner
showing --skip, none left--> exhausted     history += current
showing/exhausted --undo--> showing(prev)  current = history.pop()
exhausted --new round--> showing           history = []
any --filters change / new day--> (no round)
showing --blacklist--> showing(next)       treated as a skip
showing --lock in--> locked                today's pick saved; round kept
```
