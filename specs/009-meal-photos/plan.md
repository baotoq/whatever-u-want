# Implementation Plan: Meal Photos

**Branch**: `009-meal-photos` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

Each lock-in in the history can carry one photo. The phone shrinks it to a large and a small JPEG, the server decodes and
re-encodes both, which drops location data and proves they are images, and Postgres stores them in a new `meal_photos`
table. Photos are served only to signed-in partners and are never cached. The history shows small versions, a tap opens
the large one, and a place shows the photos of its meals.

## Technical Context

**Language/Version**: Go 1.27.5 toolchain; TypeScript 5.9 on Node 26

**Primary Dependencies**: unchanged; Go `image/jpeg` and `mime/multipart`, browser canvas

**Storage**: Postgres 18 on Neon Free (1 GB); one new table, photos capped at 750 MB

**Testing**: Go tests for the image check; Postgres tests for the photo rules; one Playwright flow

**Target Platform**: Vercel Hobby, `sin1`, still 3 functions; mobile Safari and Chrome PWA

**Performance Goals**: saved within 5 s on mobile (SC-002); re-encoding took 23–45 ms

**Constraints**: $0/month; body ≤ 1.2 MB; no image data in list queries or logs

**Scale/Scope**: 2 users, about one photo a day, about 60 MB a year

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Either partner adds, replaces or removes any photo; who added it is recorded. | Pass |
| II. Simple First | Postgres stays the only backing service, which is why photos go there and not into a file store. One table, no job, no queue. | Pass |
| III. Go Behind Thin Routes | Five handlers behind the catch-all; logic in `internal/photos`; versioned migration. | Pass |
| IV. Zero Cost | Within the current plan; the cap refuses photos before the database is full. | Pass |
| V. Meaningful Tests Only | Metadata removal, refusal of non-images, replacing, cascade, cap. AAA comments. | Pass |
| VI. Private by Default | Session for every photo, no public address, `no-store`, location removed on the server. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
specs/009-meal-photos/            plan, research, data-model, quickstart, contracts/api.md

ent/schema/meal_photo.go          # new; edge added to pick.go and partner.go
ent/migrate/migrations/           # + generated migration

internal/
├── photos/                       # new
│   ├── image.go                  # check dimensions, decode, re-encode
│   ├── photos.go                 # save, remove, read, list for a place, storage cap
│   └── *_test.go
├── history/timeline.go           # + photo on entries, without image columns
└── api/photos.go                 # handlers; router.go gets five lines

lib/
├── photos.ts                     # types, shrinking, upload
└── api.ts                        # sends FormData as it is
components/history/
├── history-entry.tsx             # small photo, add button, menu
├── meal-photo.tsx                # new: add, change, remove, retry
├── photo-view.tsx                # new: small photo and full screen, shared
└── place-photos.tsx              # new: photos on the place's detail view
app/(app)/place/page.tsx          # + place photos
e2e/meal-photo.spec.ts
README.md
```

**Structure Decision**: `internal/photos` owns the table. `internal/history` only reads who added a photo and its ID.

## Delivery Order

1. Table and migration, image check, save and read with tests.
2. US1 (P1): endpoints, photo on history entries, shrinking, adding, retry, full screen.
3. US2 (P2): change, remove, and the prompt when deleting a lock-in.
4. US3 (P3): photos on the place's detail view.
5. e2e, README, all checks, phone checks after deploy.

## Risks

| Risk | Mitigation |
|---|---|
| Real phone photos are much larger than the test images | Quality steps down above 500 KB; quickstart 7 measures real ones |
| The database fills up and blocks the whole app | 750 MB cap on photos; Neon Object Storage is the way out (R1) |
| Image columns slip into list queries and slow the history | Named columns, own table, checked in review (R7) |
| Go routes handle binary data differently on Vercel | Works in dev and production builds (R4); checked right after the first deploy |
| Slow uploads on mobile | Usually 150–300 KB; the timeout for sending is 30 s, with retry |

## Complexity Tracking

No violations against constitution v1.0.1.
