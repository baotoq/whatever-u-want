# Quickstart: A Place Ready When the App Opens

Contract: [contracts/api.md](./contracts/api.md). Run `pnpm db:migrate` once.

## Automated checks

`pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`, `pnpm test:e2e`

- Postgres: same suggestion on every read; one change for two taps; one lock-in for two taps; a blacklisted suggestion is
  replaced; all turned down, start over; only the final lock-in marks; each lock-in marks once; "Không đi" and undo.

| e2e (`e2e/today.spec.ts`) | Story |
|---|---|
| Open the app, one tap on "Chốt", the other partner sees it | US1 |
| "Đổi" on one phone shows on the other with the name; down to the last one, start over | US2 |
| A lock-in moved to yesterday: "Đã đi" by itself, "Không đi", undo | US3 |
| `e2e/offline.spec.ts`: the card offline, buttons disabled | Edge case |

## By hand after deploy

| # | Steps | Expected |
|---|---|---|
| 1 | Open the app on both phones | Same place |
| 2 | "Đổi" on one, reopen the other | Changed there too |
| 3 | "Chốt", look again the next day | Line about yesterday; the place is "Đã đi" |
