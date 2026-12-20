---

description: "Task list for 003-maps-link-autofill"
---

# Tasks: Fill a Place From a Google Maps Link

**Input**: Design documents from `/specs/003-maps-link-autofill/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md)

**Tests**: Included where Constitution V requires them: table tests for link parsing and district
matching on the URLs captured in research, `httptest` tests for the redirect walker (security),
integration tests against the local Postgres for the quota, duplicate matches and the stored
place ID; one Playwright flow that needs no network. No test calls Google or Nominatim. Every
test uses `// Arrange`, `// Act`, `// Assert` comments.

**Organization**: Tasks are grouped by user story so each story can be implemented and checked on
its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US3)
- Paths are relative to the repository root (single Next.js project, Go module at the root)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: The embedded district data; no dependency to install

- [X] T001 Write the one-off generator cmd/districts/main.go: read a geoBoundaries VNM ADM2 GeoJSON given as an argument, keep the 24 Ho Chi Minh City districts (by name **and** a longitude between 106.3 and 106.9, research R4) and Đà Lạt, map names to display names ("Quan 1" → "Quận 1", "Da Lat" → "Đà Lạt"), keep outer rings only, write internal/mapslink/districts.json per data-model.md `District.name`, `District.polygons`
- [X] T002 Download the full-resolution VNM ADM2 file from geoboundaries.org into a scratch folder (not the repo), run cmd/districts on it and commit internal/mapslink/districts.json; if it exceeds 1 MB, use the simplified file instead (research R4) and note which in the commit message

**Checkpoint**: districts.json committed with 25 districts

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The stored place ID and the quota table every story relies on

- [X] T003 Add data-model.md `Place.maps_place_id` (string, default "") with an index to ent/schema/place.go, and the new schema ent/schema/lookup_quota.go with `LookupQuota.id` (the partner's ID, PK, no edge, as built), `LookupQuota.window_started_at`, `LookupQuota.count`; run `go generate ./ent` and commit the generated client under ent/
- [X] T004 Generate the migration with `go run ./cmd/migrate diff add_maps_lookup` into ent/migrate/migrations/ and apply it locally with `go run ./cmd/migrate up`
- [X] T005 [P] (done in internal/places/mapsid.go as `NormalizeMapsPlaceID` and `MapsPlaceIDFromURL`, because `mapslink` imports `places` for duplicate matches and the reverse would be an import cycle) Add `PlaceID(raw string) (string, bool)` in internal/mapslink/parse.go: lowercase and validate `^0x[0-9a-f]{1,16}:0x[0-9a-f]{1,16}$`, and `PlaceIDFromURL(link string) string` that reads `ftid=` or `!1s0x…:0x…` without any network call (research R3)
- [X] T006 Accept optional `mapsPlaceId` on create and update in internal/places/places.go and internal/places/mutations.go per contracts/api.md "Place changes": `422` with `fields.mapsPlaceId = "invalid"` on a bad pattern; an ID in a full `mapsUrl` wins over the sent one; when `mapsUrl` changes or is cleared without an ID, `maps_place_id` is cleared (research R8); the place JSON does not expose it
- [X] T007 Integration-test T006 in internal/places/mutations_test.go: a sent ID is stored; an ID inside a full link wins; changing the link without an ID clears it; an invalid ID returns the field error
- [X] T008 [P] Add `mapsPlaceId?: string` to the create and update payload types in lib/places.ts

**Checkpoint**: migration applied, `pnpm go:test` green, place saves keep or clear the ID correctly

---

## Phase 3: User Story 1 - Paste a link, the place fills itself in (Priority: P1) 🎯 MVP

**Goal**: Pasting a Google Maps link fills in the name and the pre-reform district within 5 s,
never overwriting what the partner typed

**Independent Test**: Paste the share links of 5 known restaurants into an empty add form; each
time the name and the district are filled in within 5 seconds, and the place saves with the link

### Tests for User Story 1

- [X] T009 [P] [US1] Table-test the parser in internal/mapslink/parse_test.go with the redirect URLs captured in research.md R1 as fixtures (browser `/place/…!3d!4d`, iPhone `?q=…&ftid=`, Android `/place/<name, address>/data=…!1s`, dropped pin `/search/lat,lng` and `?q=lat,lng`, Street View, area page): name before the first comma, address segments, coordinates from `!3d!4d` and never from `@`, place ID, and `not_a_place` for Street View
- [X] T010 [P] [US1] Table-test link extraction in internal/mapslink/extract_test.go: a link inside share text is found and the rest dropped (FR-003); TikTok, Facebook and `google.com/search` links are not Maps links (FR-002); `http://` is rejected
- [X] T011 [P] [US1] Table-test districts in internal/mapslink/districts_test.go: Vincom Đồng Khởi → "Quận 1", Thảo Điền → "Quận 2", Landmark 81 → "Bình Thạnh", Đà Lạt market → "Đà Lạt", Vũng Tàu → none; address segments "Q.1", "District 1", "Quận Bình Thạnh", "Thành phố Đà Lạt" match; "Phường Bình Thạnh", "Thủ Đức", "Sài Gòn" do not (research R5)
- [X] T012 [P] [US1] Test the redirect walker in internal/mapslink/resolve_test.go with `httptest` servers and an injected allowlist: a 2-hop chain returns the final URL; a hop to a host outside the allowlist stops with `unreachable` without requesting it; a 4th hop and a loop stop; a hop slower than its budget times out; no response body is read (FR-005, FR-006)
- [X] T013 [US1] Integration-test `Lookup` in internal/mapslink/lookup_test.go with `dbtest.New` and a fake resolver and geocoder: a full link is answered without calling either and without using quota; the 31st outside lookup in an hour returns the quota error with `retryAt`, and one after the window passes; an area matching an existing place's area in another spelling comes back in the existing spelling (FR-004); a geocoder query reduced to city level is never sent (research R5)

### Implementation for User Story 1

- [X] T014 [P] [US1] Implement `Extract(text string) (string, bool)` and the per-host allowlist in internal/mapslink/extract.go (`maps.app.goo.gl`, `goo.gl/maps…`, `maps.google.com`, `www.google.com` and `google.com` with path `/maps…`, https only)
- [X] T015 [P] [US1] Implement `Parse(finalURL string) Target{Name, Address []string, Lat, Lng *float64, PlaceID string}` in internal/mapslink/parse.go per research.md R1–R3; names trimmed, spaces collapsed, cut to 120 characters
- [X] T016 [P] [US1] Implement internal/mapslink/districts.go: `//go:embed districts.json`, `ByPoint(lat, lng) (string, bool)` with an outer-ring point-in-polygon test, `ByAddress(segments []string) (string, bool)` matching folded segments last to first against the aliases of research R5 via `textkey.Fold`, with the ambiguous forms excluded
- [X] T017 [US1] Implement `Resolve(ctx, link string) (string, error)` in internal/mapslink/resolve.go: an `http.Client` with `CheckRedirect` returning `http.ErrUseLastResponse`, at most 3 hops, `https` and the allowlist checked on every `Location`, 2 s per hop, body closed unread; the client and allowlist are fields of a `Resolver` built once and injected
- [X] T018 [US1] Implement `Geocoder.Search(ctx, segments []string) (lat, lng float64, ok bool, err error)` in internal/mapslink/geocode.go: Nominatim `/search` with `countrycodes=vn`, `limit=1`, `User-Agent: whatever-u-want/1.0 (+https://github.com/baotoq/whatever-u-want)`, the address without the name, one retry without the first segment only while a street or ward segment remains, 2 s per call, a process-wide limiter spacing calls by 1 s (research R5)
- [X] T019 [US1] Implement `Lookup(ctx, client, deps, partnerID, text, editingPlaceID, now) (Result, error)` in internal/mapslink/lookup.go: extract, parse full links locally or resolve short ones, district by point then by address then by geocoder, existing-spelling area via `places.Areas`-style key match, `reason` per contracts/api.md, the quota of data-model.md `LookupQuota` charged only before the first outside call inside a `FOR UPDATE` transaction, overall deadline 4.5 s returning what is known so far (research R6, R7)
- [X] T020 [US1] Add `POST /api/maps/lookup` in internal/api/maps.go and register it in internal/api/router.go: strict JSON, `text` 1–4000 characters, optional `placeId` UUID, `429 {"error":"too_many_lookups","retryAt"}` on quota, `Cache-Control: no-store`, structured log of `reason` and host only (Constitution VI)
- [X] T021 [P] [US1] Add the lookup types and the pure fill rules in lib/maps-lookup.ts: `looksLikeMapsLink(text)` with the same host pattern as T014, and `applyLookup(values, filled, result)` returning the new values and new `filled` set, replacing a field only while it is empty or still equal to its last filled value (FR-007)
- [X] T022 [US1] Wire the lookup into components/places/place-form.tsx: call it on paste at once and after 600 ms of typing only when `looksLikeMapsLink` holds; keep `lookupFor`, drop responses for an older value, set `lookupFor` to the extracted `link` before replacing pasted share text so no second lookup starts; status line under the Maps field ("Đang đọc link…", "Không đọc được link lúc này", "Link này không trỏ tới một quán", "Tra nhiều quá, thử lại sau HH:mm"); clear `mapsPlaceId` whenever the field changes and send it with save; saving never waits for a lookup (FR-009)

**Checkpoint**: pasting a link fills name and area; typed text is never overwritten

---

## Phase 4: User Story 2 - "We already have this one" (Priority: P2)

**Goal**: The form warns when the link points to a place already in the list, blacklisted and
recently removed ones included, with who blacklisted it and why

**Independent Test**: Blacklist place A with a reason, then paste A's Maps link into a new add
form; the form warns that A exists and is blacklisted, with who and why, and offers to open A

### Tests for User Story 2

- [X] T023 [US2] Extend internal/mapslink/lookup_test.go: matches include an active place, a blacklisted place with `blacklist.by` and `reason`, and a place removed 10 days ago; a place removed 31 days ago and the place passed as `placeId` are not matched (FR-012, FR-013)

### Implementation for User Story 2

- [X] T024 [US2] Add `Matches(ctx, client, mapsPlaceID, exceptID, now)` in internal/places/places.go returning the match objects of contracts/api.md (name, status, `removedAt`, blacklist with partner and reason), and fill `matches` from it in internal/mapslink/lookup.go
- [X] T025 [P] [US2] Build components/places/maps-match-warning.tsx: "Quán này có trong danh sách rồi" with name and status; for blacklisted "<partner> chê: <reason>"; "Mở quán này" link; for a recently removed match "Khôi phục" calling the existing restore endpoint and opening the place; saving stays possible (FR-014)
- [X] T026 [US2] Show the warning in components/places/place-form.tsx under the Maps field when the current lookup has matches

**Checkpoint**: pasting a known place's link warns before saving

---

## Phase 5: User Story 3 - Fill in places we already saved (Priority: P3)

**Goal**: "Lấy từ link" on the edit form fills empty fields from the saved link

**Independent Test**: Take a saved place with a Maps link and no area, open its edit form, tap
"Lấy từ link"; the area is filled in and saves; the name is unchanged

- [X] T027 [US3] Add the "Lấy từ link" button next to the Maps field in components/places/place-form.tsx, shown when `placeId` is set and the field holds a Maps link: runs the same lookup with `placeId`, treats the saved name and area as typed (never overwritten), stores the returned `mapsPlaceId` on save (FR-011)

**Checkpoint**: an old place gets its area and joins duplicate detection after one tap and a save

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T028 Write e2e/maps-link.spec.ts: sign in, paste a full browser link with `!3d!4d` inside Quận 1 into "Thêm quán", expect the name and "Quận 1" filled in, save; open a new form, paste the same link, expect "Quán này có trong danh sách rồi" (no network needed, research R9)
- [X] T029 [P] Update README.md: the fill-in in the feature list, spec 003 in the specs line, and the attribution "District boundaries: geoBoundaries (OCHA ROAP, Government of Viet Nam), CC BY 3.0 IGO"
- [X] T030 Run the automated checks of quickstart.md (`pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec next build` still 3 functions, `pnpm test:e2e`)
- [ ] T031 Run the quickstart.md manual scenarios on a phone after deploy, starting with #1 to confirm Google answers redirects to Vercel `sin1`, and record SC-002 (20 links, ≥ 18 names, ≥ 16 areas)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none; T002 after T001
- **Foundational (Phase 2)**: T003 → T004 → T006 → T007; T005 and T008 alongside
- **US1 (Phase 3)**: after Foundational and T002
- **US2 (Phase 4)**: after US1 (needs the lookup endpoint and form wiring)
- **US3 (Phase 5)**: after US1; independent of US2, but both edit components/places/place-form.tsx, so one after the other
- **Polish (Phase 6)**: after the stories you intend to ship; T028 needs US2

### Within Each User Story

- Tests are written first and fail before the implementation
- Pure functions (extract, parse, districts) before the resolver and geocoder, those before `Lookup`, `Lookup` before the handler, the handler before the form

### Parallel Opportunities

- Setup/Foundational: T005 and T008 alongside T003–T004
- US1: T009–T012 together; T014, T015, T016 and T021 together; T017 and T018 together after T014
- US2: T025 alongside T024
- Polish: T029 alongside T028

---

## Parallel Example: User Story 1

```bash
Task: "Table-test the parser in internal/mapslink/parse_test.go"
Task: "Table-test link extraction in internal/mapslink/extract_test.go"
Task: "Table-test districts in internal/mapslink/districts_test.go"
Task: "Test the redirect walker in internal/mapslink/resolve_test.go"
```

---

## Implementation Strategy

### MVP First

1. Phase 1 Setup and Phase 2 Foundational
2. Phase 3 US1: paste a link, name and area fill in
3. Deploy and check scenario #1 of quickstart.md on a phone before going further: it proves Google
   answers from Vercel

### Incremental Delivery

1. US1 → deploy, check redirects from `sin1`
2. US2 (duplicate warning) → deploy
3. US3 ("Lấy từ link") → deploy, fill in old places
4. Polish → final deploy check and SC-002 count

---

## Notes

- [P] tasks touch different files and do not depend on unfinished tasks
- Every constrained field is cited as data-model.md `Entity.field`; data-model.md stays the
  source of truth
- The downloaded GeoJSON stays outside the repo; only the generated districts.json is committed
- Commit only when the owner asks; run tests before every push and pull request
