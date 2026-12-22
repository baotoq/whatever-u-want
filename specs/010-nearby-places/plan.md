# Implementation Plan: Places Near Me

**Branch**: `010-nearby-places` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

Places get a position from their Google Maps link when it has one, from the place ID as a marked estimate when that is
plausible, or from a partner who taps "Đang ở quán này". A new screen "Gần đây" sorts places by distance, computed on the
phone, so the partner's location is not sent. The picker can be limited to 1, 3 or 5 km.

**The estimate is the weak point**: measured, it exists for about half of phone links and is wrong for 1 in 5 of those
(research R1). The feature gets better as the couple taps "Đang ở quán này".

## Technical Context

**Language/Version**: Go 1.27.5 toolchain; TypeScript 5.9 on Node 26

**Primary Dependencies**: unchanged; browser Geolocation

**Storage**: Postgres 18; five columns on `places`

**External services**: none new; Google short links as in feature 003

**Testing**: Go table and Postgres tests; Playwright with a set location for every story (constitution V)

**Target Platform**: Vercel Hobby, still 3 functions; mobile Safari and Chrome PWA, HTTPS as location requires

**Performance Goals**: list within 5 s of the tap, nearly all of it the phone finding itself

**Constraints**: $0/month; the location leaves the phone only through "Đang ở quán này"

**Scale/Scope**: 2 users, a few hundred places

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Either partner sets or drops a position; who set it is stored. | Pass |
| II. Simple First | Columns on `places`, one screen, no map, job or geo extension. | Pass |
| III. Go Behind Thin Routes | Three handlers behind the catch-all; logic in `internal/places` and `internal/mapslink`; versioned migration. | Pass |
| IV. Zero Cost | No new service or key. | Pass |
| V. Meaningful Tests Only | Source priority, estimates, picker limit; e2e for every story. | Pass |
| VI. Private by Default | Session required; the location is processed on the phone; coordinates are never logged. | Pass |

**After design**: pass, no violations.

## Spec changes made while planning

The owner accepted approximate positions on 2026-12-22. FR-010 (place reference instead of address), FR-018 ("Sai vị trí"),
SC-003 and SC-004 were changed to match what was measured (research R1).

## Project Structure

```text
specs/010-nearby-places/          plan, research, data-model, quickstart, contracts/api.md

ent/schema/place.go               # + position columns
ent/migrate/migrations/           # + generated migration

internal/
├── districts/                    # moved out of mapslink, so places can use it
│   └── cell.go                   # new: place ID → position, checked against a district
├── mapslink/
│   ├── lookup.go                 # + position in the answer
│   └── find.go                   # new: position for a stored place
├── places/
│   ├── position.go               # new: rules, set, drop
│   ├── places.go, mutations.go   # position on create and update
│   └── list.go                   # + within
├── picker/picker.go              # passes within on
└── api/{positions,maps,places,picker}.go

lib/{location,nearby}.ts          # new: ask for the location; distance, order, texts
components/nearby/                # new: list, find-old-places, position controls
app/(app)/nearby/page.tsx         # new
app/(app)/{page,pick/page,place/page}.tsx
components/places/filter-sheet.tsx # + distance, picker only
scripts/sw.template.js            # + /nearby in the shell pages
e2e/nearby.spec.ts, e2e/offline.spec.ts
README.md
```

**Structure Decision**: `places` owns the position and its rules. The district
boundaries and place IDs live in `internal/districts`, which depends on neither, because `places` needs them on save.

## Delivery Order

1. Columns, rules, reading place IDs, with tests.
2. US2 (P1): position on save, "Đang ở quán này", "Sai vị trí", old places. Comes first because US1 is empty without it.
3. US1 (P1): location, "Gần đây", offline.
4. US3 (P2): picker limit.
5. e2e per story, written with the story; README; all checks; phone checks.

## Risks

| Risk | Mitigation |
|---|---|
| Wrong estimates make the list look unreliable | "khoảng", the area beside it, "Sai vị trí", exact positions over time |
| Google changes how place IDs are built | The district check then drops them; exact sources keep working |
| Few places have a position at first | They stay visible under "Chưa có vị trí" with the button to add one |
| The phone refuses location for installed apps on iOS | Checked by hand on both phones; the area filter remains |

## Complexity Tracking

No violations against constitution v1.1.0.
