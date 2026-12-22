# Implementation Plan: Fill a Place From a TikTok Link

**Branch**: `008-tiktok-link-autofill` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

Pasting or sharing a TikTok link fills tags, dishes, area, note and, when a pin line names it, the place's name.
The server follows short links inside TikTok, reads the caption from the public post page and matches it against
existing tags and built-in lists of food words, dishes and districts. The location tagged on the video
fills what the caption leaves open. A new `internal/tiktoklink` package, one endpoint and changes to the place form. No AI, no key, no migration.

TikTok's oEmbed endpoint no longer returns captions (research R1), so the page is the only free source. It answers
from Vercel's `sin1` region (R2).

## Technical Context

**Language/Version**: Go 1.27.5 toolchain; TypeScript 5.9 on Node 26

**Primary Dependencies**: unchanged; standard library for the lookup

**Storage**: Postgres 18, no schema change; `lookup_quota` reused

**External services**: `www.tiktok.com` post pages and the redirects of `vt.`/`vm.tiktok.com`; public, no account

**Testing**: table tests for links, page parsing and classification; Postgres tests for duplicates and the shared
quota; one Playwright test with a stubbed answer; no TikTok call in CI

**Target Platform**: Vercel Hobby, `sin1`, still 3 functions; mobile PWA

**Performance Goals**: result or failure within 5 s (server budget 4.5 s; the page took 0.75–1.95 s)

**Constraints**: $0/month; at most 2 MB read per page; TikTok hosts only; no caption or link in logs

**Scale/Scope**: 2 users, a few links a week, a few hundred places

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Either partner can use it. A video already on a blacklisted place shows who rejected it and why. | Pass |
| II. Simple First | Speeds up adding places (phase 1). One package, one endpoint, no job, cache or column. | Pass |
| III. Go Behind Thin Routes | Registered in `internal/api` behind the catch-all; logic in `internal/tiktoklink`. | Pass |
| IV. Zero Cost | Public page, no key or card; lists are embedded. | Pass |
| V. Meaningful Tests Only | Tests cover matching rules, host safety, page shapes and duplicates. AAA comments. | Pass |
| VI. Private by Default | Session required, input capped, only the link leaves the app, captions never logged. The T001 route is public but takes no input, shows no app data and is removed before anything else is built. | Pass |

**After design**: pass, no violations.

## Spec changes made while planning

FR-007 (written accents must agree), FR-011 (also Đà Lạt), FR-013 (the link in a note may become the full link)
and FR-025 (location tagged on the post, owner decision) were updated in the spec on 2026-12-22. Reasons: research
R5, R6, R8 and R9.

## Project Structure

```text
specs/008-tiktok-link-autofill/   plan, research, data-model, quickstart, contracts/api.md

internal/
├── platform/redirect/            # moved from mapslink/resolve.go, with its test
├── quota/                        # moved from mapslink/lookup.go, with its test
├── mapslink/                     # uses both; exports the district names
├── places/
│   ├── mapsid.go                 # match row building shared
│   └── tiktok.go                 # new: matches by post ID
├── tiktoklink/                   # new
│   ├── link.go                   # find and recognise links, canonical form
│   ├── page.go                   # fetch with size cap, read caption lines and the tagged location
│   ├── classify.go               # tags, dishes, districts, name
│   ├── text.go                   # words, accents and hashtags
│   ├── words.json, dishes.json
│   ├── lookup.go                 # orchestration
│   └── *_test.go
└── api/tiktok.go                 # handler; router.go gets one line

components/places/
├── place-form.tsx                # triggers, "từ link" marks, "Lấy từ link"
├── use-tiktok-lookup.ts          # new: state and filling, keeps the form file readable
└── place-match-warning.tsx       # renamed from maps-match-warning.tsx, title passed in
lib/tiktok-lookup.ts              # types, request, fill rules as pure functions
e2e/tiktok-link.spec.ts
README.md
```

**Structure Decision**: `tiktoklink` and `mapslink` stay separate and share only the redirect walker, the quota and
the district names.

## Delivery Order

1. **T001, gate**: read one video from `sin1` on a preview deployment (R2). Stop if it fails.
2. Move `redirect` and `quota` out of `mapslink`, no behaviour change.
3. US1 (P1): links, page, tags, dishes, area; endpoint; form filling, marks and messages; links arriving through 006.
4. US2 (P2): name from the pin line, else from the tagged location.
5. US3 (P3): duplicates.
6. "Lấy từ link" on edit, e2e, README, checks by hand.

## Risks

| Risk | Mitigation |
|---|---|
| TikTok starts blocking Vercel | It answered 5 of 5 (R2); a block becomes `unreachable` and the form stays manual |
| TikTok changes the page | Parsing sits in `page.go`; an unknown shape is `unreachable` and the form stays manual |
| Wrong tags annoy more than they help | Accent rule, exclusions, marks on filled values, 20-video check |
| Server used to fetch other addresses | Host list on every hop, `https` only, no automatic redirects, size cap |
| Moving 003's code breaks Maps links | Its tests move along; the 003 e2e test stays |
| `place-form.tsx` grows further | TikTok state lives in its own hook |

## Complexity Tracking

No violations against constitution v1.0.1.
