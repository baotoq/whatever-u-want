# Implementation Plan: Fill a Place From a Google Maps Link

**Branch**: `003-maps-link-autofill` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Pasting a Google Maps link into the place form fills in the name and the pre-2025 district for
places in Ho Chi Minh City and Đà Lạt, and warns when the link points to a place already in the
list, blacklisted ones included. The server follows the short link's redirects itself (Google
hosts only, no HTML downloaded), reads name, address, coordinates and Google's place ID from the
final URL, and finds the district with embedded boundaries; when a phone share carries no
coordinates, it matches the address text and falls back to Nominatim. A new `internal/mapslink`
package, one endpoint, one column on `places`, one quota table, and changes to the place form.

## Technical Context

**Language/Version**: Go 1.27.5 toolchain (`go.mod` minimum 1.25); TypeScript 5.9 on Node 26.15.1

**Primary Dependencies**: unchanged (Next.js 16.5.3 with `experimental.goRoutes`, React 19.3,
shadcn/ui, TanStack Query 5.108, TanStack Form, ent 0.14.6, pgx 5.13). Standard library only for
the lookup: `net/http` (redirects disabled), `net/url`, `encoding/json`, `embed`. No new
dependency.

**Storage**: Postgres 18; `places.maps_place_id` column and `lookup_quota` table through ent and a
committed migration. District boundaries embedded in the Go binary as JSON (geoBoundaries VNM
ADM2 2020, CC BY 3.0 IGO).

**External services**: Google Maps short-link redirects (`maps.app.goo.gl`), read as `Location`
headers only; Nominatim search (OSMF public instance) as a fallback for addresses without a
district. Both free, no account.

**Testing**: table tests for parsing and district matching on URLs captured in research;
`httptest` tests for the redirect walker; integration tests on the compose Postgres for the
quota, duplicate matches and the stored place ID; one Playwright test with a full link that
needs no network

**Target Platform**: Vercel Hobby, region `sin1` (still 3 functions); mobile Safari and Chrome PWA

**Performance Goals**: lookup result or failure within 5 s (SC-003, budget 4.5 s server side);
typically one redirect (< 0.5 s) and no geocoder call

**Constraints**: $0/month; CGO disabled; at most 12 Vercel functions; Nominatim ≤ 1 request/s for
the whole app with an identifying User-Agent; no outbound request to any host outside the
allowlist

**Scale/Scope**: 2 users, a few lookups a week; 25 districts (~50 KB to < 1 MB embedded); 1 new
endpoint, form changes on the add and edit screens

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Either partner can use the fill-in. The duplicate warning shows a blacklisted match with who blacklisted it and why, so one partner cannot quietly re-add a place the other rejected; saving is still allowed, as with 001's duplicate-name warning. | Pass |
| II. Simple First | Phase 1 scope (makes adding places, the core of 001, faster). One package, one endpoint, one column, one small table. No job, no cache, no queue. Old places are not backfilled by a job; "Lấy từ link" does it on demand. | Pass |
| III. Go Behind Thin Routes | Endpoint registered in `internal/api` behind the existing catch-all `route.go`; the handler decodes, calls `internal/mapslink`, encodes. ent schema plus versioned migration. The HTTP client is built once and injected, no other globals. | Pass |
| IV. Zero Cost | No paid API: Google is only asked for its own redirect, district data is embedded, Nominatim is free within its policy. Function count unchanged. Locations still come from pasted Maps links. | Pass |
| V. Meaningful Tests Only | Tests for real rules: URL parsing across link shapes, district matching, redirect allowlist (security), quota, duplicate matching and ID clearing. No tests of `net/http` itself; no network in CI. AAA comments. | Pass |
| VI. Private by Default | Endpoint requires a session; `text` capped at 4000 chars in a 64 KiB body, strict JSON. Outbound calls carry only the link and the place's public address (FR-017), never names, notes or partner data. Allowlisted hosts per hop and `https` only stop the endpoint from being used to fetch other URLs. Logs carry the outcome and host only. | Pass |

**Post-design re-check (after Phase 1)**: pass. Two points recorded for review: the embedded
boundary file needs an attribution line in the README (licence), and Nominatim's 1 request/s is
enforced per process plus by the per-partner quota, not globally; at two users this is far below
the limit (research R5, R7).

## Project Structure

### Documentation (this feature)

```text
specs/003-maps-link-autofill/
├── plan.md              # This file
├── research.md          # Phase 0 decisions and measurements
├── data-model.md        # maps_place_id, lookup_quota, lookup result, districts
├── quickstart.md        # Validation guide
├── contracts/
│   └── api.md           # Lookup endpoint and mapsPlaceId on places
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit-tasks, not created here)
```

### Source Code (repository root)

```text
ent/schema/
├── place.go                      # + maps_place_id, index
└── lookup_quota.go               # new: partner_id, window_started_at, count
ent/migrate/migrations/           # + generated migration

cmd/districts/main.go             # one-off: geoBoundaries GeoJSON → internal/mapslink/districts.json

internal/
├── mapslink/                     # new
│   ├── extract.go                # find the Maps link in pasted text, host allowlist
│   ├── parse.go                  # final URL → name, address, coordinates, place ID (R1–R3)
│   ├── parse_test.go             # fixtures from research
│   ├── resolve.go                # walk redirects with allowlist, 3 hops, deadline (R1, R6)
│   ├── resolve_test.go           # httptest chains
│   ├── districts.go              # embedded polygons, point-in-polygon, address aliases (R4, R5)
│   ├── districts.json
│   ├── districts_test.go
│   ├── geocode.go                # Nominatim search fallback, 1 req/s limiter (R5)
│   ├── lookup.go                 # orchestration, quota, duplicate matches (R7, R8)
│   └── lookup_test.go            # integration: quota, matches
├── places/
│   ├── places.go                 # + mapsPlaceId on create/update, clearing rule
│   └── mutations_test.go         # + ID clearing case
└── api/
    ├── router.go                 # + POST /api/maps/lookup
    └── maps.go                   # handler

components/places/
├── place-form.tsx                # lookup on paste/change, fill rules, status line, duplicate warning, "Lấy từ link"
└── maps-match-warning.tsx        # new: matches with status, blacklist reason, open/restore

lib/
├── maps-lookup.ts                # types, request, fill rules (FR-007) as pure functions
└── places.ts                     # + mapsPlaceId on the create/update payload

e2e/maps-link.spec.ts             # paste full link → filled, save, duplicate warning
README.md                         # feature line + geoBoundaries attribution
```

**Structure Decision**: same single Next.js project. All outbound HTTP lives in
`internal/mapslink`, the only package that talks to the internet; `internal/places` only stores
and validates the ID and does not depend on `mapslink`. The duplicate query is a `places`
query called from `mapslink.Lookup`.

## Delivery Order

1. Foundation: `maps_place_id` and `lookup_quota` schemas, migration; `mapsPlaceId` accepted and
   cleared on place create/update with tests; `cmd/districts` and the generated
   `districts.json`.
2. US1 (P1): `extract`, `parse`, `districts` with table tests; `resolve` with `httptest` tests;
   `geocode`; `lookup` with quota; `POST /api/maps/lookup`; form lookup with the fill rules and
   status line.
3. US2 (P2): matches in the lookup response; `maps-match-warning` with open and restore.
4. US3 (P3): "Lấy từ link" on the edit form.
5. e2e test, README (feature and attribution), quickstart manual run on a phone with real links,
   deploy check.

## Risks

| Risk | Mitigation |
|---|---|
| Google changes the redirect format | Parsing is isolated in `parse.go` with fixtures; an unknown shape returns `not_a_place` and the form stays manual (spec Assumption) |
| Google answers the short link with a consent or bot page from Vercel's IPs | Redirects answered normally from the development machine; if `sin1` ever gets a non-redirect, the lookup returns `unreachable` and the place is still saved. Verify on the first deploy (quickstart #1) |
| Nominatim refuses or is slow | Only used when the address has no district; 2 s cap; failure leaves the area empty, name still filled |
| Simplified boundaries put a place near a border in the neighbour district | Prefer full-resolution subset if < 1 MB; partner can edit; SC-002 allows 4 misses in 20 |
| The form overwrites what a partner typed | Fill rules are pure functions in `lib/maps-lookup.ts`, covered by the e2e flow; SC-004 is checked in quickstart |
| Server-side request forgery through the lookup | Per-hop host allowlist, `https` only, redirects never followed by the client automatically, `resolve_test.go` covers a foreign hop |

## Complexity Tracking

No violations against constitution v1.0.1.
