# Implementation Plan: Places Management

**Branch**: `001-places-management` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

A private, shared list of places for one couple: passcode-only sign-in (the passcode identifies the partner), places with
dishes, area, price band, Maps link, note and tags, a shared want-to-try / been-there /
blacklisted status with blacklist history, Vietnamese-insensitive search and filters, 30-day
recovery for removed places, and tag management. The UI is a mobile-first Next.js PWA of client
components; every API is a thin Go Route Handler that calls feature packages in `internal/`, which
persist through ent on Postgres (local container, Neon in production) on Vercel Hobby.

## Technical Context

**Language/Version**: Go 1.27.5 toolchain (`go.mod` minimum 1.25); TypeScript 5.9 on Node 26.15.1

**Primary Dependencies**: Next.js 16.5.3 (`experimental.goRoutes`), React 19.3, Tailwind CSS 4.3,
shadcn/ui, TanStack Query 5.108 (+ Query Devtools 5.108, development only), TanStack Form 1.33; ent 0.14.6, pgx 5.13, golang-migrate 4.20.1 (`cmd/migrate` only),
`golang.org/x/crypto` 0.62 (Argon2id), `google/uuid` 1.6

**Storage**: Postgres 18 (`compose.yaml` locally, Neon via Vercel Marketplace in production)

**Testing**: `go test` unit tests plus integration tests against the local Postgres; `go vet`,
ESLint; manual quickstart scenarios on a phone viewport

**Target Platform**: Vercel Hobby (Node for UI, one Go executable for all `route.go` handlers);
mobile Safari and Chrome, installable PWA

**Project Type**: Web application (single Next.js project with Go route handlers)

**Performance Goals**: list visible in < 2 s on mobile (SC-002); filter results in < 1 s over 500
places (SC-003); save a place in < 30 s of user time (SC-001)

**Constraints**: $0/month (Vercel Hobby, Neon free); CGO disabled; no WebSockets; no background
jobs; Hobby functions run at most 300 s

**Scale/Scope**: 2 users, up to ~500 places, ~50 tags; 7 screens

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Both partners have identical rights; status, blacklist, removal and edits record the partner and time; blacklist reasons are stored with history. Per-partner ratings are a later feature, as the spec states. | Pass |
| II. Simple First | One Next.js app on Vercel, Postgres only. No queue, cron, worker or orchestrator. The 30-day window is a query filter, so no cleanup job is needed. Code split by feature under `internal/`. | Pass |
| III. Go Behind Thin Routes | All endpoints are served by one catch-all `route.go` that hands off to an `http.ServeMux` in `internal/api` (Vercel Hobby allows 12 functions per deployment, and each `route.go` is one); no `route.ts`. Routes decode, call `internal/<feature>`, encode. One root module, CGO-free deps. ent with committed versioned migrations. DB client created lazily once; no `init` side effects. | Pass |
| IV. Zero Cost | Vercel Hobby, Neon free tier, no paid APIs. Area auto-detection deferred. | Pass |
| V. Meaningful Tests Only | Unit tests only for folding, lockout, status transitions, tag merge; integration tests on real Postgres; no route or UI snapshot tests; AAA comments. | Pass |
| VI. Private by Default | Every endpoint needs a session except health and the sign-in flow, as constitution v1.0.1 allows. Argon2id hashes, hashed session tokens, `HttpOnly`/`Secure` cookie, body limits, strict JSON, `slog` without notes or passcodes. | Pass |

**Post-design re-check (after Phase 1)**: pass against constitution v1.0.1. Planning surfaced
that the sign-in flow cannot require a session; the owner approved a PATCH amendment (1.0.0 →
1.0.1) on 2026-12-20 instead of carrying an exception. The data model keeps blacklist history and
removed places as Principles I and VI require.

**Dependencies approved by the owner on 2026-12-20**: golang-migrate 4.20.1, `golang.org/x/crypto`
0.62 (Argon2id kept over stdlib PBKDF2), `google/uuid` 1.6, TanStack Query 5.108, TanStack Query
Devtools 5.108, TanStack Form 1.33 (ent and shadcn/ui agreed earlier).

## Project Structure

### Documentation (this feature)

```text
specs/001-places-management/
├── plan.md              # This file
├── research.md          # Phase 0 decisions
├── data-model.md        # Entities, rules, status transitions
├── quickstart.md        # Run and validation guide
├── contracts/
│   └── api.md           # HTTP API contract
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit-tasks, not created here)
```

### Source Code (repository root)

```text
app/
├── layout.tsx                    # root layout, QueryClientProvider
├── manifest.ts                   # PWA manifest
├── signin/page.tsx               # US1
├── (app)/                        # route group behind AuthGate
│   ├── layout.tsx                # AuthGate + header with signed-in partner
│   ├── page.tsx                  # list, search, filters (US3)
│   ├── places/new/page.tsx       # create (US2)
│   ├── places/[id]/page.tsx      # detail, status, blacklist, remove (US4)
│   ├── places/[id]/edit/page.tsx # edit (US4)
│   ├── removed/page.tsx          # recently removed (US4)
│   └── tags/page.tsx             # tag management (US5)
└── api/
    └── [...path]/route.go        # one catch-all handing every request to internal/api

internal/api/                     # http.ServeMux with every endpoint of contracts/api.md

components/
├── ui/                           # shadcn components
├── auth-gate.tsx
└── places/                       # place form, card, filters, tag picker

lib/
├── api.ts                        # typed fetch client for contracts/api.md
└── query-keys.ts

internal/
├── platform/
│   ├── db/                       # lazy ent client (replaces spike pgxpool helper)
│   ├── httpx/                    # JSON decode/encode, error envelope, RequirePartner
│   └── dbtest/                   # throwaway test databases + migrations
├── textkey/                      # Vietnamese folding (R5)
├── auth/                         # passcode verify, lockout, sessions
├── places/                       # CRUD, filters, status + blacklist, removal window
└── tags/                         # create, rename/merge, delete, seed set

ent/
├── schema/                       # partner, session, place, blacklist_entry, tag
├── generate.go + generated client # `go generate ./ent`, committed
└── migrate/migrations/           # golang-migrate format + atlas.sum, committed

cmd/
├── migrate/                      # diff | up
└── partners/                     # set <slot> <name>, prompts for passcode
```

**Structure Decision**: one Next.js project at the repository root, as scaffolded, with the Go
module at the root so every `route.go` and `internal/` package share it (a `route.go`
requirement). Feature logic lives in `internal/<feature>`; `app/api` holds only thin handlers.
Tests sit next to the Go packages they cover (`*_test.go`).

## Delivery Order

1. Foundation: ent schema and committed generated client, schema migration plus a hand-written
   seed-tags migration, `cmd/migrate`, `cmd/partners`, `internal/platform/*`, `textkey`. Replace
   the spike's `pgxpool` helper; remove `/api/hello`; delete the scaffold `app/page.tsx`, which
   would clash with `app/(app)/page.tsx` on `/`.
2. US1 sign-in end to end (API + sign-in page + AuthGate).
3. US2 create and view places, duplicate check.
4. US3 list filters and search, area suggestions.
5. US4 status, blacklist/restore, edit, remove/restore.
6. US5 tag management.
7. PWA manifest and icons, quickstart run, Vercel deploy check.

## Risks

| Risk | Mitigation |
|---|---|
| `route.go` on Vercel is unproven for this project | Deploy step 2 (sign-in) to Vercel before building further stories |
| Neon pooler rejects pgx cached statements | Add `default_query_exec_mode=exec` to `DATABASE_URL` (research R3) |
| Preview builds migrating production | Neon preview branches required before enabling the build-time migration |
| Vercel build image lacks a Go ≥ 1.25 toolchain | Found in the first deploy; fallback is a build step that installs Go via `mise` |
| Anyone who finds the sign-in endpoint can keep both partners locked out by sending 5 wrong passcodes every 15 minutes (the lock is shared) | Accepted for two users (follows FR-002b); revisit with per-device throttling if it ever happens |
| Search text containing `%` or `_` acts as a `LIKE` wildcard | Escape them in `internal/places` before building the pattern |

## Complexity Tracking

No violations against constitution v1.0.1.
