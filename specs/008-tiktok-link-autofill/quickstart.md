# Quickstart: Fill a Place From a TikTok Link

Contract: [contracts/api.md](./contracts/api.md). Model: [data-model.md](./data-model.md). Setup as in
[001](../001-places-management/quickstart.md). No migration.

## Automated checks

```bash
pnpm go:vet
pnpm go:test
pnpm lint
pnpm exec tsc --noEmit
pnpm exec next build
pnpm test:e2e
```

- Links: every form in the data model, a link inside other text, look-alike hosts (`tiktok.com.evil.test`).
- Page: a trimmed, invented page in the real shape with several lines; deleted (`10204`); no JSON; over 2 MB.
- Classifier: "ngon nhất", "bán chạy", "sinh nhật" give no tag; "#lau", "hotpot", "cay xé" do; one, two and no
  districts; "Phường Bình Thạnh" and the street "Hai Bà Trưng" are not districts; pin lines with a name, with only
  an address, and with no pin.
- Tagged location: fills name and area only where the caption does not; a city or district tag never fills the name;
  it decides between several districts in the caption.
- Postgres: duplicates in the link field and the note, blacklisted, removed 29 and 31 days ago, and an ID that is
  the start of a longer one; Maps and TikTok share one quota.
- e2e: the browser's `/api/tiktok/lookup` answer is stubbed, so CI never calls TikTok. Paste → fields filled and
  marked; typed name and picked tag kept; duplicate warning shown; save.

## By hand

| # | Steps | Expected |
|---|---|---|
| 1 | Production, paste a link shared from the TikTok app (short link) | Filled within 5 s; the note ends with the full link |
| 2 | Share a video from TikTok to the app (Android, 006) | Same, without pasting |
| 3 | Pick a tag and type a name first, then paste | Both kept |
| 4 | Paste a second video's link | Untouched values are replaced, edited ones stay |
| 5 | Save, paste the same video again as a short link | Warning with name and status; saving still works |
| 6 | Blacklist that place, paste again | Warning shows who and why |
| 7 | Paste a photo post and a profile link | Photo: filled or "không đọc được"; profile: "không trỏ tới một video" |
| 8 | 20 food videos from Vietnamese creators | SC-002 to SC-004: ≥ 15 with a fitting tag, ≤ 2 wrong tags, ≤ 2 wrong names |
| 9 | Vercel logs after the tests | No caption and no link |
