# Quickstart: Places Near Me

Contract: [contracts/api.md](./contracts/api.md). Model: [data-model.md](./data-model.md). Run `pnpm db:migrate` once.

## Automated checks

`pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`, `pnpm test:e2e`

- Go: known place IDs give the known position; an ID whose cell is in another district gives none.
- Postgres: which source wins; changing and removing the link; a rejected estimate does not return; `find` keeps an
  existing position; `within` limits the picker and combines with its filters.

| e2e (`e2e/nearby.spec.ts`, location set by the browser) | Story |
|---|---|
| Three places by link; the order and distances follow the location, and change after moving; one without a position is under "Chưa có vị trí" | US1 |
| Location refused: message, and the way back to the list | US1 |
| "Đang ở quán này" gives a place its position; it then leads the list; "Tìm vị trí cho quán cũ" fills one with a place ID | US2 |
| Picker with 1 km suggests only the near place, then says none are left | US3 |
| Requests are watched: the location appears only in the confirmed `PUT` | FR-007 |
| `e2e/offline.spec.ts`: the nearby list opens offline with distances | Edge case |

## By hand, on phones after deploy

| # | Steps | Expected |
|---|---|---|
| 1 | iPhone and Android, installed app: open "Gần đây" outside | Asks once, list within 5 s |
| 2 | Compare 5 distances with Google Maps "đo khoảng cách" | Exact ones within 100 m |
| 3 | "Tìm vị trí cho quán cũ" | Note how many were found and how many are wrong |
| 4 | Tap "Đang ở quán này" at a restaurant | Distance becomes about 0 m |
| 5 | Refuse location in the phone's settings | Message, rest of the app works |
