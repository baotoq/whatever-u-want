# Quickstart: Fill a Place From a Google Maps Link

How to prove the fill-in works. Contracts: [contracts/api.md](./contracts/api.md). Model:
[data-model.md](./data-model.md). Setup is the same as
[feature 001](../001-places-management/quickstart.md); run `go run ./cmd/migrate up` once more
for `maps_place_id` and `lookup_quota`.

## Automated checks

```bash
pnpm go:vet
pnpm go:test
pnpm lint
pnpm exec next build
pnpm test:e2e
```

- Table tests in `internal/mapslink` parse the redirect URLs captured during research (browser,
  iPhone, Android, dropped pin, Street View, area page) into name, address, coordinates and
  place ID.
- District tests: known coordinates fall in the right district, Thảo Điền in "Quận 2", the
  Đà Lạt market in "Đà Lạt", Vũng Tàu in none; address text forms ("Q.1", "District 1",
  "Thành phố Đà Lạt") match, "Phường Bình Thạnh" and "Thủ Đức" do not; a geocoder query reduced
  to city level is not sent.
- `Resolve` tests on `httptest` servers: a 2-hop chain is followed, a hop to a foreign host stops,
  a loop and a 4th hop stop, a slow hop times out.
- Integration tests on Postgres: the quota refuses the 31st outside lookup in an hour, allows it
  after the window, and does not count locally parsed links; the place being edited is not in
  its own matches; duplicate matches include blacklisted and recently removed places and exclude
  places removed over 30 days ago; a saved `mapsPlaceId` is cleared when the link changes.
- The e2e test pastes a full browser link with coordinates (no network), sees the name and
  "Quận 1" filled in, saves, then pastes the same link into a new form and sees the duplicate
  warning.

## Manual scenarios (phone, production or `pnpm dev`)

These need real Google links and call Google and Nominatim; run them by hand, not in CI.

| # | Story | Steps | Expected |
|---|---|---|---|
| 1 | US1 | In Google Maps on iPhone, share a restaurant in Quận 1, copy, paste into "Thêm quán" | Name and "Quận 1" within 5 s |
| 2 | US1 | Same from Android Google Maps | Same |
| 3 | US1 | Type a name first, then paste a link | Name kept, area filled |
| 4 | US1 | Paste a link, then paste a different one without editing | Both fields follow the second link |
| 5 | US1 | Paste the whole share text "Tên quán\nhttps://maps.app.goo.gl/…" | Field keeps only the link |
| 6 | US1 | Paste a Hà Nội restaurant | Name filled, area empty, no error |
| 7 | US1 | Paste a TikTok link | No lookup, saved as a plain link |
| 8 | US1 | Airplane mode, paste a short link | "Không đọc được link lúc này", save still works |
| 9 | US2 | Blacklist a place with a reason, paste its link in a new form | Warning with status, who and why, "Mở quán này" |
| 10 | US2 | Remove a place, paste its link | Warning offers "Khôi phục" |
| 11 | US3 | Open an old place with a link and no area, tap "Lấy từ link" | Area filled, name unchanged, saved only on "Lưu" |
| 12 | SC-002 | 20 restaurant links from both cities | ≥ 18 names, ≥ 16 areas right |
