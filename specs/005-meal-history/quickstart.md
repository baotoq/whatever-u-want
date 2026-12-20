# Quickstart: Meal History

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

- `internal/history/summary_test.go`: totals, ties, top-3 cut, area folding, partner with 0.
- `internal/history/history_test.go`: two timeline pages without gap or repeat, `day` in `UTC+7`,
  `restorable`, month boundaries in `UTC+7`, deletion and today's pick falling back.
- `e2e/history.spec.ts`: lock in a uniquely named place, see it under "Hôm nay", delete it.
- `next build` still lists 3 dynamic functions.

## Backdating for manual checks

Lock-ins on other days or months need rows aged in the local dev database only:

```sql
UPDATE picks SET picked_at = picked_at - interval '1 month' WHERE id = '<id>';
```

## Manual scenarios (phone viewport, 390×844)

Seed: places A, B, C, D with areas "Quận 1", "quan 1", "Bình Thạnh" and none; tags on A and B.

| # | Story | Steps | Expected |
|---|---|---|---|
| 1 | US1 | Partner 1 locks in A, then partner 2 locks in B the same day; open "Lịch sử" from the list | "Hôm nay" with B ("Chốt cuối", by partner 2) above A (by partner 1), with times |
| 2 | US1 | Tap A | A's detail view opens |
| 3 | US1 | Fresh database, open "Lịch sử" | "Chưa chốt quán nào" with a button to "Hôm nay ăn gì?" |
| 4 | US2 | Blacklist A, remove B, rename C after locking them in | A shows "Đã chê" and opens; B shows "Đã xóa" and opens "Mới xoá"; C shows its new name |
| 5 | US2 | Backdate B's removal by 31 days | B's entry stays, tapping it does nothing |
| 6 | US3 | Lock in A three times, B twice, C once this month | 6 lần chốt, 3 quán, top A 3 then B 2; areas "Quận 1" 5 (A and B folded), "Bình Thạnh" 1; split by partner |
| 7 | US3 | Tap the previous month | That month's numbers, or "tháng này chưa chốt quán nào"; the control stops at the first month |
| 8 | US4 | Delete B's lock-in from today | Confirmation says it cannot be undone; B is gone; A is today's pick in the picker; the month count drops by one on both phones |
| 9 | US4 | Both partners delete the same entry | The second sees "đã xoá rồi" and the list refreshes |
| 10 | Edge | Lock in at 23:50 and 00:10 (backdate) | Each sits under its own Vietnam day |
| 10b | US1 | Lock in A, then B, then remove B | "Chốt cuối" moves to A, matching today's pick in the picker |
| 11 | Edge | Insert 100 picks with SQL, scroll to the end | Pages load as you scroll; each pick appears once (SC-002) |
