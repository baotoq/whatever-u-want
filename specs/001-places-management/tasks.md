---

description: "Task list for 001-places-management"
---

# Tasks: Places Management

**Input**: Design documents from `/specs/001-places-management/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md)

**Tests**: Included where Constitution V requires them: unit tests for rule-bearing domain logic
and integration tests against the local Postgres. No route-level or UI tests. Every test uses
`// Arrange`, `// Act`, `// Assert` comments.

**Organization**: Tasks are grouped by user story so each story can be implemented and checked on
its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Paths are relative to the repository root (single Next.js project, Go module at the root)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Dependencies and removal of spike leftovers

- [X] T001 Add Go dependencies `entgo.io/ent@v0.14.6`, `github.com/golang-migrate/migrate/v4@v4.20.1`, `golang.org/x/crypto@v0.62.0`, `golang.org/x/term@v0.49.0`, `github.com/google/uuid@v1.6.0` with `go get`, then `go mod tidy` in go.mod
- [X] T002 [P] Add `@tanstack/react-query@5.108.9`, `@tanstack/react-query-devtools@5.108.9` (dev), `@tanstack/react-form@1.33.6` with pnpm in package.json
- [X] T003 [P] Initialise shadcn/ui (`pnpm dlx shadcn@4.24.1 init`) and add button, input, textarea, label, badge, dialog, sheet, select, checkbox, sonner into components/ui/
- [X] T004 Remove the spike: delete app/api/hello/route.go and the scaffold app/page.tsx; make app/api/health/route.go return only `{"status":"ok"}` / `503 {"status":"unhealthy"}` per contracts/api.md
- [X] T005 [P] Add `DATABASE_URL_UNPOOLED` to .env.example and scripts `db:migrate` (`go run ./cmd/migrate up`) and `build` (`go mod download && go run ./cmd/migrate up && next build`) in package.json

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema, migrations, shared Go platform code and the client shell every story uses

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T006 Create ent schema for Partner in ent/schema/partner.go with fields per data-model.md `Partner.id`, `Partner.display_name`, `Partner.passcode_hash`, `Partner.created_at`, and the single-row SigninLock in ent/schema/signin_lock.go per data-model.md `SigninLock.failed_attempts`, `SigninLock.first_failed_at`, `SigninLock.locked_until`
- [X] T007 [P] Create ent schema for Session in ent/schema/session.go per data-model.md `Session.id`, `Session.partner_id`, `Session.token_hash` (unique), `Session.created_at`, `Session.last_seen_at`, `Session.expires_at`
- [X] T008 [P] Create ent schema for Place in ent/schema/place.go per data-model.md `Place.name`, `Place.name_key`, `Place.dishes`, `Place.dishes_key`, `Place.area`, `Place.area_key`, `Place.price_band`, `Place.maps_url`, `Place.note`, `Place.status`, `Place.created_by`, `Place.updated_by`, `Place.removed_at`, `Place.removed_by`, with indexes on `name_key` and `area_key` and a UUIDv7 default ID
- [X] T009 [P] Create ent schema for BlacklistEntry in ent/schema/blacklist_entry.go per data-model.md `BlacklistEntry.place_id`, `BlacklistEntry.blacklisted_by`, `BlacklistEntry.reason`, `BlacklistEntry.previous_status`, `BlacklistEntry.restored_by`, `BlacklistEntry.restored_at`
- [X] T010 [P] Create ent schema for Tag in ent/schema/tag.go per data-model.md `Tag.name`, `Tag.name_key` (unique), with the many-to-many edge to Place that yields the `PlaceTag` join table (cascade deletes)
- [X] T011 Add ent/generate.go (`//go:generate go run -mod=mod entgo.io/ent/cmd/ent generate ./schema`), run `go generate ./ent`, and keep the generated client committed under ent/
- [X] T012 Implement `cmd/migrate` with `diff <name>` (ent versioned diff, golang-migrate format), `new <name>` (empty up/down files + re-hash `atlas.sum`) and `up` (golang-migrate with pgx/v5 over `DATABASE_URL_UNPOOLED`, falling back to `DATABASE_URL`) in cmd/migrate/main.go
- [X] T013 Generate the initial schema migration with `go run ./cmd/migrate diff init` into ent/migrate/migrations/
- [X] T014 Write the seed-tags migration with `go run ./cmd/migrate new seed_tags`, inserting the FR-017 tags with their folded `Tag.name_key` (data-model.md) values, in ent/migrate/migrations/
- [X] T015 [P] Implement `Fold(string) string` (NFD, drop combining marks, `đ`/`Đ`→`d`, lower-case, trim, collapse spaces; research R5) in internal/textkey/textkey.go
- [X] T016 [P] Unit-test `Fold` with Vietnamese cases (`Phở`→`pho`, `Đà Lạt`→`da lat`, `  Quận   1 `→`quan 1`, emoji kept) in internal/textkey/textkey_test.go
- [X] T017 Replace the spike pool with a lazily created ent client over the pgx stdlib driver (`sync.Once`, no `init`) in internal/platform/db/db.go
- [X] T018 [P] Implement JSON helpers: `DecodeJSON` (64 KiB `MaxBytesReader`, `DisallowUnknownFields`), `WriteJSON`, `WriteError` with the error envelope and `422` field map from contracts/api.md, in internal/platform/httpx/json.go
- [X] T019 [P] Implement the test helper that creates a throwaway database on the compose Postgres, applies ent/migrate/migrations, and drops it on cleanup, in internal/platform/dbtest/dbtest.go
- [X] T020 [P] Implement the typed fetch client (`credentials: "include"`, `ApiError` with status, code and fields; 401 redirects to `/signin`) in lib/api.ts and query keys in lib/query-keys.ts
- [X] T021 Add `Providers` (QueryClient with refetch-on-focus, Devtools only when `NODE_ENV === "development"`) in components/providers.tsx and wrap it in app/layout.tsx with `lang="vi"` and Vietnamese metadata

**Checkpoint**: `go generate ./ent`, `go run ./cmd/migrate up`, `go test ./internal/textkey/...` and `pnpm build` succeed

---

## Phase 3: User Story 1 - Only the two of us get in (Priority: P1) 🎯 MVP

**Goal**: Each partner signs in with a personal passcode; nobody else can see or change data.

**Independent Test**: With no places, both partners sign in and see the empty list; wrong
passcodes lock after 5 tries; signed-out requests get `401`.

### Tests for User Story 1

- [X] T022 [P] [US1] Unit-test the lockout rules (first failure opens the window, 5th failure inside 15 min locks, window expiry resets, success clears, locked attempts change nothing) in internal/auth/lockout_test.go
- [X] T023 [US1] Integration-test sign-in end to end (each partner's passcode signs in as that partner, wrong passcode fails, shared lockout blocks both partners with a retry time, duplicate passcodes refused, session slide only after an hour, sign-out invalidates the token, expired session rejected) in internal/auth/auth_test.go

### Implementation for User Story 1

- [X] T024 [P] [US1] Implement the lockout state machine as a pure function over data-model.md `SigninLock.failed_attempts`, `SigninLock.first_failed_at`, `SigninLock.locked_until` in internal/auth/lockout.go
- [X] T025 [P] [US1] Implement Argon2id hash and constant-time verify in PHC string form for data-model.md `Partner.passcode_hash`, enforcing the FR-002 minimum of 6 characters on set, in internal/auth/passcode.go
- [X] T026 [US1] Implement sessions (32-byte token, SHA-256 stored as data-model.md `Session.token_hash`, create, lookup with lazy delete of expired rows, hourly slide of `Session.last_seen_at`/`Session.expires_at`, delete) in internal/auth/sessions.go
- [X] T027 [US1] Implement `SignIn(passcode)` combining the shared lock, verification against both partners' hashes and session creation, in internal/auth/signin.go
- [X] T028 [US1] Implement `RequirePartner(w, r)` (reads `wuw_session`, writes `401`, re-issues the cookie with a fresh 30-day `Max-Age` when the session slid) and cookie set/clear helpers in internal/platform/httpx/auth.go
- [X] T029 [US1] Implement `cmd/partners set <slot> <display-name>` that prompts for the passcode twice without echo (`x/term`), refuses a passcode equal to the other partner's, and upserts data-model.md `Partner.id` and `Partner.display_name` with the hash, in cmd/partners/main.go
- [X] T030 [P] [US1] Add routes `POST /api/auth/signin` (429 with `retryAfter`), `POST /api/auth/signout`, `GET /api/auth/me` in app/api/auth/signin/route.go, app/api/auth/signout/route.go, app/api/auth/me/route.go
- [X] T031 [P] [US1] Build the sign-in page (passcode field only, generic error, lockout message with retry time) with TanStack Form in app/signin/page.tsx
- [X] T032 [US1] Build `AuthGate` (calls `/api/auth/me`, redirects to `/signin`) in components/auth-gate.tsx and the signed-in layout with partner name and sign-out in app/(app)/layout.tsx
- [X] T033 [US1] Add the empty places list page as the signed-in landing screen in app/(app)/page.tsx
- [ ] T034 [US1] Deploy to Vercel with Neon (preview branches on), set both passcodes with `cmd/partners` against production, and confirm quickstart scenarios 1–3 and 12 on a phone (owner performs the account steps)

**Checkpoint**: US1 works locally and on Vercel; `route.go` on Vercel is proven

---

## Phase 4: User Story 2 - Save a place we want to try (Priority: P1)

**Goal**: Save a place in seconds with optional details and tags; both partners see it.

**Independent Test**: Add a name-only place and a fully filled place; the other partner sees both
with "added by".

### Tests for User Story 2

- [X] T035 [US2] Integration-test create (defaults to `want_to_try`, folded keys written, tags created on the fly and reused case-insensitively, created/updated by recorded) and the duplicate check (matches active and recently removed, ignores hidden) in internal/places/places_test.go

### Implementation for User Story 2

- [X] T036 [P] [US2] Implement `EnsureByNames` (trim, validate, fold to data-model.md `Tag.name_key`, create missing, reuse existing) for data-model.md `Tag.name` in internal/tags/tags.go
- [X] T037 [US2] Implement place create, get-by-id (404 for hidden) and check-name with validation of data-model.md `Place.name`, `Place.dishes`, `Place.area`, `Place.price_band`, `Place.maps_url`, `Place.note` and the response mapping of the Place object in contracts/api.md, in internal/places/places.go
- [X] T038 [US2] Add routes `POST /api/places` and `GET /api/places` (newest first, no filters yet) in app/api/places/route.go, `GET /api/places/check-name` in app/api/places/check-name/route.go, and `GET /api/places/{id}` in app/api/places/[id]/route.go
- [X] T039 [P] [US2] Build the tag picker (choose existing, type to create) in components/places/tag-picker.tsx
- [X] T040 [P] [US2] Build `PlaceForm` with TanStack Form: validators mirroring the data-model.md Place limits, price band select, debounced duplicate warning that does not block save, `422` field errors mapped onto fields, in components/places/place-form.tsx
- [X] T041 [P] [US2] Build `PlaceCard` (name, area, price, tags, status, added by) in components/places/place-card.tsx
- [X] T042 [US2] Add the create page in app/(app)/places/new/page.tsx, the read-only detail page with Maps link in app/(app)/places/[id]/page.tsx, and render the list with an add button in app/(app)/page.tsx

**Checkpoint**: US1 + US2 usable together; quickstart scenarios 4–6 pass

---

## Phase 5: User Story 3 - Browse and filter the list (Priority: P2)

**Goal**: Narrow the list by status, tags, area, price and Vietnamese-insensitive search.

**Independent Test**: With 30 seeded places, each filter alone and combined returns only matches;
blacklisted places hidden by default.

### Tests for User Story 3

- [X] T043 [US3] Integration-test listing (status, all-tags match, folded area, price bands, search on name and dishes without diacritics, `%`/`_` treated literally, blacklisted hidden unless requested, removed excluded, newest first) in internal/places/list_test.go

### Implementation for User Story 3

- [X] T044 [US3] Implement `List(filter)` over data-model.md `Place.status`, `Place.area_key`, `Place.price_band`, `Place.name_key`, `Place.dishes_key` and tag links, escaping `LIKE` wildcards in the folded query, in internal/places/list.go
- [X] T045 [P] [US3] Implement area suggestions (distinct `Place.area` of active places matched on data-model.md `Place.area_key` prefix, max 10) in internal/places/areas.go and route `GET /api/areas` in app/api/areas/route.go
- [X] T046 [US3] Parse and validate the list query parameters from contracts/api.md (`422` on bad values) in app/api/places/route.go
- [X] T047 [P] [US3] Build the search box (debounced) and filter sheet synced to URL search params in components/places/filters.tsx
- [X] T048 [P] [US3] Build the area input with suggestions in components/places/area-input.tsx and use it in components/places/place-form.tsx
- [X] T049 [US3] Wire filters into the list: query from URL params, "no place matches" state with clear filters, "show blacklisted" toggle, in app/(app)/page.tsx

**Checkpoint**: quickstart scenarios 7–8 pass

---

## Phase 6: User Story 4 - Update status, edit and remove (Priority: P2)

**Goal**: Mark visited, blacklist with reason and restore, edit, remove and recover within 30
days.

**Independent Test**: One place goes want to try → been there → blacklisted → restored, gets
edited, removed and restored, with the other partner seeing each change.

### Tests for User Story 4

- [ ] T050 [P] [US4] Unit-test status transitions (allowed changes, `blacklisted` only via blacklist, restore returns the previous status, remove/restore leaves status alone) in internal/places/status_test.go
- [ ] T051 [US4] Integration-test mutations (partial update with null clears and full tag list replace, blacklist creates one open entry, restore closes it, removed visible for 30 days then hidden and not restorable, history kept) in internal/places/mutations_test.go

### Implementation for User Story 4

- [ ] T052 [P] [US4] Implement the transition rules as pure functions over data-model.md `Place.status` and `BlacklistEntry.previous_status` in internal/places/status.go
- [ ] T053 [US4] Implement update (omitted = unchanged, `null` = clear, `tags` = full list), set status, blacklist with data-model.md `BlacklistEntry.reason`, restore from blacklist, remove and restore-removed using `Place.removed_at`/`Place.removed_by` and the 30-day window, each in one transaction, in internal/places/mutations.go
- [ ] T054 [US4] Add `PATCH`/`DELETE` to app/api/places/[id]/route.go and routes app/api/places/[id]/restore/route.go, app/api/places/[id]/status/route.go, app/api/places/[id]/blacklist/route.go, app/api/places/removed/route.go per contracts/api.md
- [ ] T055 [P] [US4] Add detail-page actions (status toggle, blacklist dialog with optional reason, blacklist info with who/when/why, restore, remove with confirmation) in app/(app)/places/[id]/page.tsx
- [ ] T056 [P] [US4] Add the edit page reusing `PlaceForm` in app/(app)/places/[id]/edit/page.tsx
- [ ] T057 [P] [US4] Add the recently removed page with restore in app/(app)/removed/page.tsx

**Checkpoint**: quickstart scenarios 9–10 pass

---

## Phase 7: User Story 5 - Manage tags (Priority: P3)

**Goal**: Rename, merge and delete tags from a tag list.

**Independent Test**: Rename a tag onto an existing one and confirm the merge; delete a tag and
see it gone from every place.

### Tests for User Story 5

- [ ] T058 [US5] Integration-test tags (list with counts, rename, rename onto existing name returns conflict without `merge`, merge re-links without duplicates and deletes the source, delete removes links) in internal/tags/tags_test.go

### Implementation for User Story 5

- [ ] T059 [US5] Implement list with place counts, create, rename/merge on data-model.md `Tag.name_key` in one transaction, and delete, in internal/tags/tags.go
- [ ] T060 [US5] Add route `POST /api/tags` in app/api/tags/route.go (`GET` was added early with US2 for the tag picker) and `PATCH`/`DELETE /api/tags/{id}` in app/api/tags/[id]/route.go
- [ ] T061 [US5] Build the tag management page (rename with merge confirmation, delete showing usage count) in app/(app)/tags/page.tsx

**Checkpoint**: quickstart scenario 11 passes

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T062 [P] Add the PWA manifest (name, Vietnamese short name, theme colour, standalone display) in app/manifest.ts and icons in public/icons/
- [ ] T063 [P] Review every `slog` call in internal/ and app/api/ so no notes, reasons, passcodes or tokens are logged (Constitution VI)
- [ ] T064 [P] Document setup, `cmd/partners`, migrations and deploy in README.md
- [ ] T065 Run `pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm build` and all quickstart.md scenarios on a 390×844 viewport
- [ ] T066 Deploy to Vercel and run the quickstart deploy check on a real phone, including installing to the home screen

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none
- **Foundational (Phase 2)**: after Setup; blocks every story
- **US1 (Phase 3)**: after Foundational; every later story needs `RequirePartner` and the signed-in layout from US1
- **US2 (Phase 4)**: after US1
- **US3 (Phase 5)** and **US4 (Phase 6)**: after US2 (both need places to exist); independent of each other
- **US5 (Phase 7)**: after US2 (tags are created there); independent of US3 and US4
- **Polish (Phase 8)**: after the stories you intend to ship

### Within Each User Story

- Tests are written first and fail before the implementation
- Pure rule functions before services, services before routes, routes before pages
- T034 (Vercel deploy) gates further stories: if `route.go` does not run on Vercel, stop and revisit the plan

### Parallel Opportunities

- Setup: T002, T003, T005 alongside T001
- Foundational: T007–T010 after T006; T015, T016, T018, T019, T020 at any point in the phase
- US1: T022, T024, T025 together; T030 and T031 together once T027–T028 are done
- US2: T036, T039, T040, T041 together
- US3 and US4 can run side by side after US2; US5 can join them

---

## Parallel Example: User Story 1

```bash
Task: "Unit-test the lockout rules in internal/auth/lockout_test.go"
Task: "Implement the lockout state machine in internal/auth/lockout.go"
Task: "Implement Argon2id hash and verify in internal/auth/passcode.go"
```

## Parallel Example: User Story 2

```bash
Task: "Implement EnsureByNames in internal/tags/tags.go"
Task: "Build the tag picker in components/places/tag-picker.tsx"
Task: "Build PlaceForm in components/places/place-form.tsx"
Task: "Build PlaceCard in components/places/place-card.tsx"
```

---

## Implementation Strategy

### MVP First

1. Phase 1 Setup, Phase 2 Foundational
2. Phase 3 US1, then **deploy to Vercel (T034)** and validate on a phone
3. Phase 4 US2: the first version the couple can actually use

### Incremental Delivery

1. US1 + US2 → deploy → start collecting places
2. US3 (filters) and US4 (status, blacklist, remove) → deploy
3. US5 (tag management) → deploy
4. Polish → final deploy check

---

## Notes

- [P] tasks touch different files and do not depend on unfinished tasks
- Every constrained field is cited as data-model.md `Entity.field`; data-model.md stays the
  source of truth for limits and enum values
- Commit only when the owner asks; run tests before every push and pull request
