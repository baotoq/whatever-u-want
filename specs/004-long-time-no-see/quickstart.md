# Quickstart: "Lâu rồi chưa ăn"

How to prove the feature works. Contracts: [contracts/api.md](./contracts/api.md). Model:
[data-model.md](./data-model.md). Setup is the same as
[feature 001](../001-places-management/quickstart.md). There is no new migration.

## Automated checks

```bash
pnpm go:vet
pnpm go:test
pnpm lint
pnpm exec tsc --noEmit
pnpm exec next build
pnpm test:e2e
```

- `internal/places/gap_test.go`: the 30-day boundary, the `UTC+7` calendar day, never picked
  counting from the added date, and only `been_there` places qualifying.
- `internal/picker/choose_test.go`: with a seeded random source, 10 places with 2 long unpicked
  over 1,000 draws give each long-unpicked place 13–21% and each other place 5–11% (SC-001).
- Integration tests on Postgres: `Suggest` with a recent, a long-unpicked and a normal place
  (weights 1 / 4 / 2), and the "Nhớ quán cũ" list from the US2 independent test.
- The existing e2e tests still pass; this feature adds none (research R8).
- `next build` still lists 3 dynamic functions.

## Backdating for manual checks

The UI cannot create old picks, so age rows in the local dev database only:

```sql
UPDATE picks SET picked_at = now() - interval '60 days' WHERE place_id = '<id>';
UPDATE places SET created_at = now() - interval '45 days' WHERE id = '<id>';
```

## Manual scenarios (phone viewport, 390×844)

Seed: 3 "đã ăn" places last picked 35, 60 and 90 days ago; 1 "đã ăn" place picked 10 days ago;
1 blacklisted place picked 100 days ago; 1 "muốn thử" place picked 50 days ago; 1 "đã ăn" place
never picked and added 45 days ago; 1 "đã ăn" place never picked and added yesterday.

| # | Story | Steps | Expected |
|---|---|---|---|
| 1 | US1 | Pick until the 60-day place comes up | Card shows "Lâu rồi chưa ăn · 60 ngày" |
| 2 | US1 | Pick until the never-picked 45-day place comes up | Card shows "Lâu rồi chưa ăn · Chưa chốt lần nào" |
| 3 | US1 | Reload the page while a long-unpicked place is shown | Same place, label still there |
| 4 | US1 | Pick until the "muốn thử" place comes up | No label |
| 5 | US2 | Tap "Nhớ quán cũ" on the picker | List opens: 90, 60, the 45-day never-picked place, 35; no other place |
| 6 | US2 | Tap "Nhớ quán cũ" on the places list | Same list in one tap |
| 7 | US2 | Partner 2 opens the list at the same time | Same places, same order |
| 8 | US3 | Tap "Chốt quán này" on the 90-day place | Toast; the place leaves the list; partner 2's picker shows it as today's pick |
| 9 | US3 | Partner 2 blacklists a listed place; partner 1 taps "Chốt quán này" on it | Refused with "Quán này vừa bị xoá hoặc bị chê"; the list refreshes without it |
| 10 | US3 | Tap a place name; tap its Maps link | Detail view opens; Google Maps opens |
| 11 | US2 | Backdate nothing, fresh database | "Chưa có quán nào để nhớ" message instead of an empty screen |
| 12 | Edge | Set a pick exactly 30 calendar days ago | Not in the list; appears the next day |
