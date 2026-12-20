# Implementation Plan: Share From Other Apps

**Branch**: `006-share-target` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

**Depends on feature 007**: the share is sent with `POST` and answered by feature 007's service
worker on the device, so nothing about a share reaches the server (owner decision, spec
Clarifications). Build 006 after 007.

The installed app registers as an Android share target with `POST /share`. The service worker
keeps the shared title, text and link in Cache Storage and redirects to a small static page that
moves them into device storage for up to 24 hours and opens "Thêm quán",
which turns it into form values: the first Google Maps link into the Maps field, the first line
before it into the name, everything else into the note, within the feature 001 limits. Feature
003's lookup then runs on the Maps link as if pasted. Sign-in in between keeps the share. Nothing
is saved until the partner taps "Lưu quán". Frontend only: no endpoint, table or Go change; one `fetch` handler added to the service worker.

## Technical Context

**Language/Version**: TypeScript 5.9 on Node 26.15.1 (no Go change)

**Primary Dependencies**: unchanged (Next.js 16.5.3 `MetadataRoute.Manifest` with `share_target`,
React 19.3, TanStack Form and Query, shadcn/ui `Dialog`). No new dependency.

**Storage**: browser Cache Storage (`wuw-share`, briefly), `localStorage` (`wuw.share`, 24 h) and
`sessionStorage` (`wuw.place-draft`); no server storage

**Testing**: one Playwright file posting shares through the service worker; the Android share
sheet by hand (research R6)

**Target Platform**: Android Chrome with the PWA installed; iPhone unchanged; Vercel Hobby, still
3 functions (`/share` is static)

**Project Type**: Web application (single Next.js project with Go route handlers)

**Performance Goals**: prefilled form in under 3 s from the share menu (SC-001): one static page,
then the existing "Thêm quán"

**Constraints**: $0/month; needs feature 007's service worker; shared content never reaches the
server before save

**Scale/Scope**: 2 users; 1 manifest member, 1 new page, changes to "Thêm quán", the place form
and the sign-in page

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Either partner can share; the saved place records who added it, as in feature 001. | Pass |
| II. Simple First | No server code, no queue; one `fetch` handler in feature 007's service worker, one static page and form prefill. Feature 001's installable PWA is reused. | Pass |
| III. Go Behind Thin Routes | No new route; saving goes through the existing `POST /api/places` and its validation. | Pass |
| IV. Zero Cost | No service, no paid API, function count unchanged. | Pass |
| V. Meaningful Tests Only | One e2e file for the parsing rules and the sign-in hand-over; no new test runner. | Pass |
| VI. Private by Default | Signed-out shares show only the sign-in screen (FR-013); the service worker answers the share on the device, so shared content never reaches the server or a log before save (FR-015). | Pass |

**Post-design re-check (after Phase 1)**: pass. No API or schema change.

## Project Structure

### Documentation (this feature)

```text
specs/006-share-target/
├── plan.md              # This file
├── research.md          # R1–R6
├── data-model.md        # Device storage and parsing rules
├── quickstart.md        # Local and Android checks
├── contracts/
│   └── share.md         # Manifest, /share, /places/new?from=share, /signin
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit-tasks, not created here)
```

### Source Code (repository root)

```text
app/
├── manifest.ts                   # + share_target (POST)
├── share/page.tsx                # new: move the share from the cache to device storage, go to the form (R3)
├── signin/page.tsx               # after sign-in, go to the form when a share waits
└── (app)/places/new/page.tsx     # read the share, draft prompt, banner (R3, R4)

components/places/place-form.tsx  # lookup on open for a shared Maps link; duplicate check on prefilled names; draft callback (R4, R5)

lib/
└── share.ts                      # new: parseShare, pending share and draft storage (R2, R3)

scripts/sw.template.js            # + POST /share handler, /share in the shell routes (R1)

e2e/share.spec.ts                 # new (R6), in the production-build Playwright project
playwright.config.ts              # production project also runs share.spec.ts
```

**Structure Decision**: frontend only. The parsing rules live in `lib/share.ts`, next to
`lib/maps-lookup.ts` whose `looksLikeMapsLink` they reuse.

## Delivery Order

0. Done: feature 007 is on `main` (`2e146de`) and this branch is rebased on it. The worker's
   source is `scripts/sw.template.js` (turned into `public/sw.js` by `scripts/build-sw.mjs`); it
   registers only in production builds, so the share e2e tests run in the production-build
   Playwright project. `/share` joins the worker's shell routes so a share opens offline too.
1. Foundation: `lib/share.ts` (`parseShare`, pending share with the 24-hour rule), manifest
   member, `POST /share` handler in the service worker, `/share` page.
2. US1 + US2 (both P1): "Thêm quán" reads the share; place form runs the lookup on open and checks
   duplicates of a prefilled name; banner for "no link" and "shortened"; e2e cases for Maps,
   social and plain text.
3. US3 (P2): sign-in hand-over; e2e signed-out case.
4. Edge: draft in `sessionStorage` and the replace prompt (FR-012).
5. Quickstart: local URL check, then the Android checks after deploy.

## Decision

With `GET`, the shared text would sit in the `/share` request URL, which Vercel's request log may
keep. The owner chose `POST` answered by feature 007's service worker instead (spec
Clarifications, 2026-12-20), so this feature waits for 007.

## Risks

| Risk | Mitigation |
|---|---|
| Android apps put the link in `text`, `url` or both | `parseShare` reads both and keeps each link once (R2); quickstart covers Maps and three social apps |
| Google Maps share text format changes | Name falls back to `title`, then to empty; feature 003 still fills from the link |
| A redirect drops the share before it is stored | `/share` sits outside the auth gate and moves the share to `localStorage` before navigating (R3) |
| The service worker is not active yet when a share arrives (first launch right after install), so `POST /share` reaches Vercel and fails | Feature 007 registers the worker on the first visit, before installing is possible in practice; the e2e test waits for activation; quickstart #1 checks a fresh install |
| Feature 007's design changes how the worker is built (hand-written file or a library) | Delivery step 0 reads 007's code first; the handler is a few lines either way |
| The installed app does not appear in the share menu | Android may need the PWA reinstalled to pick up a new `share_target`; quickstart #1 after deploy settles it |
| Changing `PlaceForm` breaks editing | Lookup on open and the duplicate rule apply only without `placeId`; existing e2e tests rerun |

## Complexity Tracking

No violations against constitution v1.0.1.
