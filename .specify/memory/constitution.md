# whatever-u-want Constitution

## Core Principles

### I. Both Partners Decide

The product exists so two partners can agree on where to eat without one person proposing and
the other only rejecting.

- Every decision flow (picking, filtering, swiping) MUST let both partners contribute input with
  equal weight. A flow where one partner only proposes and the other only accepts or rejects is
  out of scope.
- Every rating, veto and comment MUST record which partner gave it. Ratings are kept per partner,
  never merged into a single shared score at write time.
- Rejections ("chê") are first-class data, not noise: they MUST be stored and available to later
  filtering and suggestions.
- The MVP serves exactly one couple. Multi-couple tenancy is out of scope until a constitution
  amendment adds it.

Rationale: the user problem is decision friction between two people, not a lack of restaurants.

### II. Simple First, Overengineer by Phase

The project is also a learning playground, but complexity arrives only in its planned phase.

- The MVP MUST run as one Next.js app deployed to Vercel, with Postgres as the only backing
  service, besides Neon Object Storage for photos. No queues, brokers, background workers, workflow engines, cron jobs or orchestrators
  (Aspire, NATS, River, Temporal, Vercel Queues) before the phase that introduces them.
- Phases, in order:
  1. MVP: places list, tags and status, per-partner rating and rejection, "Hôm nay ăn gì?" picker,
     taste learned per tag for the couple.
  2. Shared swipe mode (polling), separate taste profile per partner.
  3. Transactional outbox and Vercel Queues; delayed rating reminders.
  4. Aspire for local orchestration; OpenTelemetry.
  5. Self-hosted services: NATS, River, standalone Go services.
- A plan that pulls in a later phase's infrastructure MUST justify it in its Complexity Tracking
  table, or it fails the Constitution Check.
- Code MUST stay modular by feature (`internal/<feature>`) so later phases add adapters instead
  of rewriting features.

Rationale: shipping a usable app first keeps the project alive; the module boundaries keep the
overengineering phases additive.

### III. Go Behind Thin Routes

- API endpoints MUST be Go Route Handlers (`app/**/route.go`). A `route.ts` handler is allowed
  only where `route.go` cannot do the job (e.g. WebSocket upgrades, a platform SDK with no Go
  equivalent), and the plan MUST name the reason.
- `route.go` files MUST stay thin: parse and validate the request, call a function in
  `internal/<feature>`, write the response. Business logic and SQL MUST NOT live in route files.
- Every route shares one Go process in production. Routes MUST NOT use `init` side effects,
  `http.DefaultServeMux`, `flag`, or global registries; shared clients (DB pool) are created
  lazily once in a shared `internal` package.
- All Go code belongs to the single root module `github.com/baotoq/whatever-u-want`. Go
  dependencies MUST build with CGO disabled.
- Persistence uses ent on Postgres. Schema changes go through versioned migrations committed to
  the repo; never edit the production schema by hand.
- Before writing Next.js code, read the matching guide in `node_modules/next/dist/docs/`; the
  installed Next.js version differs from older training data.

Rationale: `route.go` is experimental; thin routes keep the domain portable if it has to move to
`route.ts` or a standalone Go service later.

### IV. Zero Cost

- The deployed app MUST fit the Vercel Hobby plan and the Neon free tier. No feature may require
  a paid plan, a credit card on file, or a usage-billed API (e.g. Google Places autocomplete).
- Place locations are entered as pasted Google Maps links plus manual fields.
- Any change that introduces a recurring cost requires a constitution amendment first.

Rationale: a side project for two people should cost nothing to keep running.

### V. Meaningful Tests Only

- Domain logic with real rules (filtering, picker randomness constraints, rating aggregation,
  swipe matching) MUST have unit tests.
- Persistence and route behaviour that matter MUST have integration tests against a real
  Postgres (local container), not mocks of the database.
- Every feature MUST have at least one end-to-end test in `e2e/` that covers its main flow, and
  its plan and tasks MUST name it. Calls to outside services are stubbed there. A feature without
  one is not done.
- Tests that only restate the code, assert framework behaviour, or cover trivial getters MUST
  NOT be added.
- Every test uses Arrange / Act / Assert sections marked with `// Arrange`, `// Act`,
  `// Assert` comments.
- Tests run before every push and pull request; they are not required after every edit.

Rationale: tests should protect behaviour that can break, not inflate a count.

### VI. Private by Default

- Every endpoint except health checks and the sign-in flow (signing in, and listing the partner
  display names the sign-in screen needs) MUST require an authenticated partner. The auth
  mechanism is decided in the first feature spec that needs it.
- Secrets and connection strings come only from environment variables. They MUST NOT appear in
  code, committed config, logs, tests or commit messages. Only `.env.example` with local
  development values is committed.
- Request input is validated at the route boundary: bounded body size
  (`http.MaxBytesReader`), strict JSON decoding, explicit field validation.
- Logs use structured `log/slog` fields and MUST NOT contain personal notes, comments or
  credentials.

Rationale: the data is a couple's private history; leaking it is worse than any outage.

## Technology Stack & Constraints

| Area | Choice |
|---|---|
| Toolchain pins | `mise.toml`: Go 1.27.5, Node 26.15.1 LTS, pnpm 12.30.1 |
| Web | Next.js 16.5.3 (App Router, Turbopack), React 19.3, TypeScript 5.9, Tailwind CSS 4.3, shadcn/ui |
| App shape | Progressive Web App, mobile-first layouts |
| API | Go Route Handlers (`experimental.goRoutes`); `go.mod` minimum Go 1.25 |
| Data | Postgres 18; ent with the pgx v5 driver; Neon Object Storage (S3 API) for photos |
| Local dev | `podman compose up -d` (Postgres), `pnpm dev`, env in `.env.local` |
| Hosting | Vercel Hobby; Neon Postgres via the Vercel Marketplace (pooled connection string) |
| Specs | Spec Kit 1.5.1 with the Claude integration |

- Upgrades to a newer major version of any pinned tool or framework go through a spec or a
  constitution amendment, not a drive-by change.
- `pnpm build` runs `go mod download` before `next build`, because Next.js does not download
  Go modules during builds.

## Development Workflow

- Each feature follows Spec Kit: `/speckit-specify` → (`/speckit-clarify`) → `/speckit-plan` →
  `/speckit-tasks` → `/speckit-implement`. The spec and the plan are reviewed by the owner
  before implementation starts.
- One feature per spec, sized to ship on its own and usable by the couple when merged.
- Every plan passes the Constitution Check: list each principle and either confirm compliance or
  record the justified violation in Complexity Tracking.
- Code style: `gofmt` and `go vet` clean for Go, ESLint clean for TypeScript. No comments that
  restate self-explanatory code.
- Git: short-lived branches off `main`, squash-merged; `main` stays deployable. Commits and
  pushes happen only when the owner asks.

## Governance

- This constitution overrides other project conventions. Where it conflicts with a spec or plan,
  the constitution wins until amended.
- Amendments are made with `/speckit-constitution`, state the reason, and bump the version:
  MAJOR for removing or redefining a principle, MINOR for adding a principle or materially
  expanding guidance, PATCH for wording fixes.
- Moving to the next phase in Principle II is a MINOR amendment that records the phase change.
- Reviews of plans and pull requests check compliance with every principle; unjustified
  complexity is a reason to reject.

**Version**: 1.3.0 | **Ratified**: 2026-12-20 | **Last Amended**: 2026-12-29

1.3.0 (owner request): meal photos may live in Neon Object Storage, for feature 033. The project stays
in phase 1.

1.2.0 (owner request): the couple's taste per tag moves from phase 2 to phase 1 for feature 015. It
needs no infrastructure of phase 2; the project stays in phase 1.

1.1.0 (owner request): every feature needs an end-to-end test, after feature 004 had shipped without
one.
