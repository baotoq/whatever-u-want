# Quickstart: Offline Viewing

How to prove the feature works. Contract: [contracts/api.md](./contracts/api.md). Model:
[data-model.md](./data-model.md). Setup is the same as
[feature 001](../001-places-management/quickstart.md). There is no new migration.

The service worker registers only in production builds. Check offline behaviour with
`pnpm exec next build && pnpm exec next start`, not `pnpm dev`.

## Automated checks

```bash
pnpm go:vet
pnpm go:test
pnpm lint
pnpm exec tsc --noEmit
pnpm exec next build
pnpm test:e2e
```

- `internal/places`: snapshot content (blacklisted in, removed out, `lastPick` filled).
- `e2e/offline.spec.ts` (production-build project): offline reload shows the list with the
  marker, a detail view opens, writes are disabled; filters give the same results online and
  offline; sign-out offline leaves no place name.
- `next build` still lists at most 3 dynamic functions.

## Manual scenarios (phone, app installed, after deploy)

Seed: 20 places with tags, areas, one blacklisted, one picked today.

| # | Story | Steps | Expected |
|---|---|---|---|
| 1 | US1 | Open the list online, airplane mode, close and reopen from the home screen | List within 1 s with "Đang offline · Cập nhật lúc HH:mm" |
| 2 | US1 | Offline, open any place, tap its Maps link | Detail with blacklist and "chọn lần cuối"; Maps opens |
| 3 | US1 | Offline, open "Hôm nay ăn gì?" | Today's pick read-only, "Cần có mạng để chọn quán" |
| 4 | US2 | Offline, try add, status, blacklist, lock-in, tags | Each disabled with "Cần có mạng để lưu thay đổi" |
| 5 | US2 | Type in "Sửa quán", go offline, save | Save fails, text stays |
| 6 | US3 | Chrome devtools "Slow 3G" on desktop, reload | Stored list within 1 s, replaced when fresh data arrives |
| 7 | US3 | Offline, then back online | Marker gone and data fresh within 5 s, filters kept |
| 8 | US4 | Offline, filter by tag + area + price, search "pho" | Same results as online |
| 9 | US5 | Sign out offline, reopen | Sign-in screen only, "Cần có mạng để đăng nhập" |
| 10 | US5 | Set `sessionExpiresAt` in `wuw.snapshot` to the past in devtools, reopen offline | Sign-in screen, snapshot gone |
| 11 | Edge | Fresh install, open offline | "Chưa có dữ liệu trên máy này, mở lại khi có mạng nhé" |
| 12 | Edge | Deploy a new version, open online twice | The new version runs (worker updated) |
