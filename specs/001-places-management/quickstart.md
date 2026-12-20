# Quickstart: Places Management

How to run the feature locally and prove it works. Contracts:
[contracts/api.md](./contracts/api.md). Model: [data-model.md](./data-model.md).

## Prerequisites

- `mise install` (Go 1.27.5, Node 26.15.1, pnpm 12.30.1)
- Podman or Docker with compose
- `pnpm install` and `go mod download`

## Setup

```bash
podman compose up -d
cp .env.example .env.local
set -a; . ./.env.local; set +a
go run ./cmd/migrate up
go run ./cmd/partners set 1 "Anh"
go run ./cmd/partners set 2 "Em"
pnpm dev
```

`cmd/partners` asks for each passcode without echoing it. `.env.example` holds both
`DATABASE_URL` and `DATABASE_URL_UNPOOLED`; locally they point at the same container.

## Automated checks

```bash
pnpm go:vet
pnpm go:test
pnpm lint
pnpm build
```

`go test` needs the compose Postgres running; integration tests create and drop their own
databases. `go vet ./...` and `go test ./...` fail on dynamic route folders such as `[...path]`, which
are not valid Go import paths; the scripts skip them and `pnpm build` compiles them.

## Manual scenarios (phone viewport, 390×844)

Run with two browsers (or one normal + one private window), one per partner.

| # | Story | Steps | Expected |
|---|---|---|---|
| 1 | US1 | Open `/` signed out | Sign-in screen, no place data; `GET /api/places` returns `401` |
| 2 | US1 | Enter a wrong passcode 5 times, then a right one | Generic error each time; 6th attempt says when to retry, for both partners |
| 3 | US1 | Enter partner 2's passcode, close and reopen the tab | Still signed in; header shows partner 2 |
| 4 | US2 | Partner 1 saves a place with only a name | Appears first, status "muốn thử" |
| 5 | US2 | Partner 1 saves "Phở Thìn" with all fields and tags `việt`, `rẻ`, then types "phở thìn " again | Detail shows every field; duplicate warning on the second, save still allowed |
| 6 | US2 | Partner 2 refreshes the list | Both places visible, "added by" partner 1 |
| 7 | US3 | Search `pho` | "Phở Thìn" matches |
| 8 | US3 | Filter tags `việt` + `rẻ`, then area `quan 1` against a place in "Quận 1" | Only places with both tags; area matches regardless of diacritics |
| 9 | US4 | Partner 2 blacklists "Phở Thìn" with reason; partner 1 restores it | Hidden from default list with who/why shown; restore returns the previous status |
| 10 | US4 | Remove a place, open "mới xóa", restore it | Gone from list, listed under recently removed, back after restore |
| 11 | US5 | Create tag "hàn quốc", rename it to "hàn" | Asked to merge; places of both end up tagged "hàn" |
| 12 | US1 | Sign out | Back to sign-in screen; old cookie gets `401` |

## Deploy check (Vercel)

1. Neon integration installed with **preview branches** enabled, so `DATABASE_URL` and
   `DATABASE_URL_UNPOOLED` are injected per environment.
2. Run `cmd/partners set` once against the production database (unpooled URL) from a local
   shell.
3. After deploy: `/api/health` returns `200`; scenarios 1, 4 and 9 pass on a real phone; the app
   installs to the home screen.
