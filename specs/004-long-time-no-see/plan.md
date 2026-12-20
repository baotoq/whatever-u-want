# Implementation Plan: "Lâu rồi chưa ăn"

**Branch**: `004-long-time-no-see` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

The picker gives "been there" places that have not been locked in for more than 30 calendar days
(or, if never locked in, were added more than 30 days ago) twice the normal chance, and labels them
"Lâu rồi chưa ăn". A new "Nhớ quán cũ" screen lists those places, longest gap first, with a one-tap
lock-in. Everything is derived from the existing `places` and `picks` tables with one grouped
query: no new table, column or migration. The gap rule lives in `internal/places`, the weights in
`internal/picker`; one new endpoint, one new field on the place object, one new page.

## Technical Context

**Language/Version**: Go 1.27.5 toolchain (`go.mod` minimum 1.25); TypeScript 5.9 on Node 26.15.1

**Primary Dependencies**: unchanged (Next.js 16.5.3 with Go route handlers, React 19.3, shadcn/ui,
TanStack Query 5.108, ent 0.14.6, pgx 5.13). No new dependency.

**Storage**: Postgres 18; no schema change. Reads `places` and `picks`.

**Testing**: `go test` unit tests for the gap rule and the three weights; integration tests on
the compose Postgres for `Suggest` with all three weights and for the list; no new e2e test
(research R8)

**Target Platform**: Vercel Hobby, region sin1 (still 3 functions); mobile Safari and Chrome PWA

**Project Type**: Web application (single Next.js project with Go route handlers)

**Performance Goals**: "Nhớ quán cũ" in under 1 s for several hundred places (SC-003): two queries
(places with tags, grouped last pick) and a sort in Go. The suggest request swaps its 7-day pick
query for the grouped query: same number of round trips.

**Constraints**: $0/month; CGO disabled; no background job; at most 12 Vercel functions; fixed
`UTC+7` zone, no tzdata

**Scale/Scope**: 2 users, up to ~500 places, a few picks per day; 1 new screen, a label on the
suggestion card, 2 entry links

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Lock-ins by either partner count the same; both see the same list and order; either can lock in from the list, recorded with who did it. Blacklisted places stay excluded, so a rejection is never undone by age. | Pass |
| II. Simple First | Extends the phase 1 picker. No table, cache or job; derived per request. | Pass |
| III. Go Behind Thin Routes | One route in `internal/api` behind the existing catch-all; rule in `internal/places`, weights in `internal/picker`. No migration needed. | Pass |
| IV. Zero Cost | No service, no paid API, function count unchanged. | Pass |
| V. Meaningful Tests Only | Unit tests for the new rule and weighting; integration tests for `Suggest` and the list; no test for the reused lock-in. AAA comments. | Pass |
| VI. Private by Default | The endpoint requires a session; no input besides the cookie; logs carry no place data. | Pass |

**Post-design re-check (after Phase 1)**: pass. The place object changes only additively
(`longUnpicked`), and `internal/places` still does not depend on `internal/picker`.

## Project Structure

### Documentation (this feature)

```text
specs/004-long-time-no-see/
├── plan.md              # This file
├── research.md          # R1–R8
├── data-model.md        # Derived gap, weights, list order
├── quickstart.md        # Validation guide with backdating
├── contracts/
│   └── api.md           # GET /api/places/missed, longUnpicked field
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit-tasks, not created here)
```

### Source Code (repository root)

```text
internal/
├── places/
│   ├── gap.go                    # new: UTC+7 zone, DaysSince, LongUnpicked, LastPicks (R1, R3)
│   ├── gap_test.go               # new: boundary table (unit)
│   ├── missed.go                 # new: Missed list (R5), same eager loads as ListRemoved
│   ├── missed_test.go            # new: integration
│   ├── list.go                   # EligibleIDs also returns status and created_at
│   └── places.go                 # + longUnpicked on the place object
├── picker/
│   ├── choose.go                 # + LongUnpicked, weight 4 (R2)
│   ├── choose_test.go            # three-weight statistical test (SC-001)
│   ├── picker.go                 # Suggest uses LastPicks; zone from places
│   └── picker_test.go            # + long-unpicked case through Suggest
└── api/
    ├── router.go                 # + GET /api/places/missed
    └── places.go                 # + listMissed handler

app/(app)/
├── missed/page.tsx               # new "Nhớ quán cũ" screen
├── page.tsx                      # + "Nhớ quán cũ" link
└── pick/page.tsx                 # + "Nhớ quán cũ" button

components/picker/suggestion-card.tsx   # + "Lâu rồi chưa ăn" label
components/places/long-unpicked.ts      # label text shared by card and list

lib/
├── places.ts                     # + longUnpicked type
└── query-keys.ts                 # + missed key
```

**Structure Decision**: same single Next.js project. The gap rule sits in `internal/places`
because the place object and the list need it; `internal/picker` reads it to set weights. No new
package.

## Delivery Order

0. Land feature 003 on `main` first, then rebase this branch on it (see Risks). Both change the
   place object, `toPlace` and `lib/places.ts`.
1. Foundation: `gap.go` with its unit test; `longUnpicked` on the place object; client type.
2. US1 (P1): third weight in `choose.go` with the statistical test; `Suggest` switched to
   `LastPicks` with the long-unpicked case next to `TestRecentPicksAreSuggestedLessOften`; label on
   the suggestion card.
3. US2 (P2): `places.Missed` with its integration test, `GET /api/places/missed`, the screen and
   both entry points.
4. US3 (P2): "Chốt quán này" on the list through `POST /api/picks`, refusal handling.
5. Quickstart run with backdated rows; deploy check on a phone.

## Risks

| Risk | Mitigation |
|---|---|
| Off-by-one around 30 days or midnight | One table test for the boundary in `gap_test.go`; calendar dates compared in `UTC+7`, never hours |
| Every place was added after feature 001 went live (December 2026), so no place passes 30 days from its added date until mid-January 2027: the feature shows nothing for its first month, then every "đã ăn" place never locked in crosses the line at once. SC-005 ("first two months") effectively gets one month | Follows from the spec's rule of counting from the added date (owner to confirm). After the burst the list is sorted and labelled "Chưa chốt lần nào", and the weight only doubles |
| Feature 003 is not merged yet and touches the same place object, `toPlace` and `lib/places.ts`; the local dev database already has 003's migration `20261220140539`, which this branch does not have, so `go run ./cmd/migrate up` here fails on an unknown version. Test databases are created fresh per test and are not affected | Land 003 first and rebase (Delivery Order step 0) |
| Grouped query scanning into Go types (`max(picked_at)`) | Covered by the list integration test on real Postgres |
| Statistical test flakiness | Seeded `rand.NewPCG`, ranges not exact counts, as in feature 002 |

## Complexity Tracking

No violations against constitution v1.0.1.
