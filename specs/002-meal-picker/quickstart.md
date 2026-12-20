# Quickstart: "Hôm nay ăn gì?" Picker

How to prove the picker works. Contracts: [contracts/api.md](./contracts/api.md). Model:
[data-model.md](./data-model.md). Setup is the same as
[feature 001](../001-places-management/quickstart.md); run `go run ./cmd/migrate up` once more
for the `picks` table.

## Automated checks

```bash
pnpm go:vet
pnpm go:test
pnpm lint
pnpm exec next build
pnpm test:e2e
```

- Unit tests in `internal/picker` cover the weighted choice with a seeded random source: uniform
  spread without recent picks (SC-003) and half the chance for recent picks (SC-004).
- Integration tests on Postgres cover the eligible pool (blacklisted, removed, filters,
  `exclude`), lock-in rules and today's pick across the `UTC+7` day boundary.
- The e2e test picks a place, skips once, undoes the skip and locks it in.

## Manual scenarios (phone viewport, 390×844)

Seed: 10 places, 2 blacklisted, 1 removed, two areas, a mix of tags and prices.

| # | Story | Steps | Expected |
|---|---|---|---|
| 1 | US1 | Tap "Hôm nay ăn gì?" on the list | Picker opens with one eligible place in under 3 s |
| 2 | US1 | Start with no places at all | "Chưa có quán nào" with a link to add one |
| 3 | US2 | Skip until no place is left | 7 different places, then "đã bỏ qua hết" with "Chọn lại từ đầu" |
| 4 | US2 | Skip twice, tap "Quay lại" | The previous place is back; the skip list shows who skipped each |
| 5 | US2 | Reload the page mid-round | Same place and skips |
| 6 | US3 | Set area to one area, pick 10 times | Every place is in that area; reopening the picker keeps the filter |
| 7 | US3 | Filter on a tag no place has | "Không có quán nào khớp" with "Bỏ lọc" |
| 8 | US4 | Partner 1 locks in a place; partner 2 opens the picker | Partner 2 sees it as today's pick, by partner 1 |
| 9 | US4 | Tap "Đã ăn rồi" on a "muốn thử" pick | Status is "đã ăn" for both partners |
| 10 | US4 | Open the locked-in place's detail view | Shows when and by whom it was last picked |
| 11 | Edge | Blacklist the current suggestion from the picker | Next place is shown; the place is blacklisted with the reason |
