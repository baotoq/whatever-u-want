---

description: "Task list for 008-tiktok-link-autofill"
---

# Tasks: Fill a Place From a TikTok Link

**Input**: Design documents from `/specs/008-tiktok-link-autofill/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md)

**Tests**: Only for rules that can break: links and hosts, page shapes, matching, the shared quota,
duplicates, and one Playwright flow with a stubbed lookup. No test calls TikTok. Every test uses
`// Arrange`, `// Act`, `// Assert` comments.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US3)
- Paths are relative to the repository root

## Phase 1: Gate

**⚠️ Nothing else starts before this passes. If it fails, stop and tell the owner (research R2).**

- [ ] T001 Add a temporary `GET /api/tiktok-probe` in internal/api/router.go that reads one fixed public video page and returns only HTTP status, bytes, milliseconds and whether a caption was found; push the branch with the owner's OK, call it 5 times on the Vercel preview, note the result in research.md R2, then remove the route

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Share 003's code without changing how Maps links behave

- [ ] T002 Move internal/mapslink/resolve.go and resolve_test.go to internal/platform/redirect (`Resolver`, `ErrUnreachable`, the User-Agent), with the host rules passed in; mapslink keeps `NewResolver` with its own hosts
- [ ] T003 Move `chargeQuota`, `QuotaError` and the limits from internal/mapslink/lookup.go to internal/quota, with the quota cases of lookup_test.go; update internal/api/maps.go
- [ ] T004 In internal/mapslink/districts.go export the district names and `ByAddress` for use by tiktoklink; export `existingSpelling` from internal/places instead of mapslink
- [ ] T005 [P] Create internal/tiktoklink/link.go and link_test.go: find the first TikTok link in text, tell short, post and other pages apart, post ID, canonical link, host rule for the redirect walker (data-model.md); cases for every form, a link inside text, `tiktok.com.evil.test`, `http`, user info and a port
- [ ] T006 [P] Create internal/tiktoklink/page.go and page_test.go: fetch the canonical page with no automatic redirects and a 2 MB cap, read `statusCode`, caption lines (`contents[].desc`, else `desc`) and the tagged location; invented fixtures in the real shape for several lines, deleted (`10204`), no JSON and too large (research R1)

**Checkpoint**: the 003 tests still pass from their new places

---

## Phase 3: User Story 1 - Tags, dishes and area fill themselves in (Priority: P1) 🎯 MVP

**Goal**: A pasted or shared TikTok link fills tags, dishes, area and note

**Independent Test**: paste a food video's link into an empty form; within 5 seconds a fitting tag, the
dishes, the area and the caption are there, and the place saves once a name is typed

- [ ] T007 [P] [US1] Create internal/tiktoklink/words.json (10 starter tags, Vietnamese and English words, safe unaccented forms, excluded phrases such as "sinh nhật") and dishes.json (about 120 dishes with their tags) (research R6, R7)
- [ ] T008 [US1] Create internal/tiktoklink/classify.go and classify_test.go: the accent rule, whole-hashtag matching, existing tags by name and by word list, dishes longest first in caption order within 300 characters, districts of Ho Chi Minh City, Hanoi and Đà Lạt; cases from quickstart.md
- [ ] T009 [US1] In classify.go add the area rule: exactly one district in the caption, else the tagged location's district from its address or name; with several, the tagged one if it is among them, else `areasFound` (FR-011, FR-025)
- [ ] T010 [US1] Create internal/tiktoklink/lookup.go and lookup_test.go: link → quota → redirects → page → classify within 4.5 s, reasons as in contracts/api.md, area in the existing spelling, tags read from the database; Postgres case that Maps and TikTok lookups share one quota
- [ ] T011 [US1] Create internal/api/tiktok.go and register `POST /api/tiktok/lookup`; validation, `429` body and `no-store` as for Maps; log only the reason and counts (FR-023)
- [ ] T012 [P] [US1] Create lib/tiktok-lookup.ts: types, request, `looksLikeTikTokLink`, and pure fill rules for text fields, tags and the note (link kept whole, caption shortened, link replaced in place when the note has other text)
- [ ] T013 [US1] Create components/places/use-tiktok-lookup.ts: runs on paste, 600 ms after typing, and once on open for a new place whose link or note holds a TikTok link (covers 006); drops late results; remembers what it filled; values from a Maps link win for name and area
- [ ] T014 [US1] In components/places/place-form.tsx connect the hook to the link and note fields, mark filled fields "từ link" until edited, and show the messages of contracts/api.md
- [ ] T015 [US1] Write e2e/tiktok-link.spec.ts with `/api/tiktok/lookup` stubbed: fields filled and marked, a picked tag kept, saved; then a TikTok link shared into the form triggers the lookup

**Checkpoint**: US1 works on its own

---

## Phase 4: User Story 2 - The name (Priority: P2)

**Goal**: The name fills in when a pin line or the tagged food place gives it

**Independent Test**: a pinned caption fills the name without the address; a caption with neither leaves it empty

- [ ] T016 [US2] In classify.go and classify_test.go add the name rule: a line starting with 📍, then 📌 or 🏠, up to the first separator or house number; else the tagged location's name if its category is "Food and Drink"; cases for an en dash, an address-only pin, a city tag and no source
- [ ] T017 [US2] Fill the name through the hook with the same rules, never over a typed name; extend the e2e case with a typed name that stays

---

## Phase 5: User Story 3 - Already saved this video (Priority: P3)

**Goal**: The form warns when the video is already on a place

**Independent Test**: save a place with a video, blacklist it, paste the video again; the warning shows who and why

- [ ] T018 [US3] Create internal/places/tiktok.go and tiktok_test.go: places whose `maps_url` or `note` holds the post ID, sharing the match row with mapsid.go; cases for both fields, blacklisted, removed 29 and 31 days ago, the edited place, and an ID that starts a longer one
- [ ] T019 [US3] Return `matches` from the lookup whenever the ID is known, also when the page cannot be read
- [ ] T020 [US3] Rename components/places/maps-match-warning.tsx to place-match-warning.tsx with the title passed in; show it for TikTok matches; e2e case for the warning

---

## Phase 6: Polish

- [ ] T021 Show "Lấy từ link" on the edit form for a TikTok link in the link field or the note (FR-018)
- [ ] T022 [P] Update README.md: the feature and where the caption comes from
- [ ] T023 Run `pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` and `pnpm test:e2e`
- [ ] T024 After deploy, the scenarios of quickstart.md by hand, including a real short link, a photo post and the 20-video check (SC-002 to SC-004)

## Dependencies & Execution Order

- T001 before everything. T002–T006 before the stories; T002 and T003 both edit lookup.go, so finish one before the other.
- US1: T007 → T008 → T009 → T010 → T011; T012 → T013 → T014 → T015.
- US2 needs T008 and T013. US3 needs T010 and T014. US2 and US3 do not need each other.
- Parallel: T005, T006 and T007; the Go chain and T012.

## Implementation Strategy

US1 alone is worth shipping. The gate costs one small route and one push; everything after it depends on the answer.

## Notes

- The caption and the link never reach a log
- Commit only when the owner asks; run tests before every push and pull request
