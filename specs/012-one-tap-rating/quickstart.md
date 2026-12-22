# Quickstart: One-Tap Rating

Contract: [contracts/api.md](./contracts/api.md). Run `pnpm db:migrate` once.

Checks: `pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`, `pnpm test:e2e`

- Go: chances with ratings (SC-003); one rating per partner; replaced value; "Không đi" and undo; blacklisted refused.

| e2e (`e2e/rating.spec.ts`) | Story |
|---|---|
| Yesterday's line: one tap on each phone, both names shown; tap again removes | US1 |
| Both "Dở": the offer, and one tap blacklists | US2 |
| Detail view: rate an old place; "Cả hai mê" in the list | US3 |

By hand after deploy: rate yesterday's meal on both phones; look at the same place on the other one.
