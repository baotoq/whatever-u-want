# Quickstart: Meal Photos

Contract: [contracts/api.md](./contracts/api.md). Model: [data-model.md](./data-model.md). Setup as in
[001](../001-places-management/quickstart.md); run `pnpm db:migrate` once for `meal_photos`.

## Automated checks

`pnpm go:vet`, `pnpm go:test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`, `pnpm test:e2e`

- Image check: a JPEG with location data comes out without it; a PNG named `.jpg`, a cut-off file, and one over 1600 px
  are refused.
- Postgres: add, replace (the old ID answers not found), remove, delete the lock-in; adding to a missing lock-in; the
  storage cap; a place's photos newest first; photos stay when a place is removed.
- e2e: add a photo to a lock-in, open it full screen, see it on the place, remove it; without a session the photo's
  address answers 401.

## By hand, on phones after deploy

| # | Steps | Expected |
|---|---|---|
| 1 | iPhone: take a photo from "Thêm ảnh" | Preview at once, saved within 5 s, right way up |
| 2 | Android: pick one from the library | Same |
| 3 | iPhone: pick a HEIC photo | Works |
| 4 | Open the history on the other phone | Same photo, right name |
| 5 | Turn on airplane mode while sending, then off, tap "Thử lại" | Saved without choosing again |
| 6 | Copy a photo's address, sign out, open it | Not shown |
| 7 | Take 10 photos in a real restaurant and note their stored sizes | Average under 400 KB; otherwise lower the quality (research R2) |
| 8 | Delete the lock-in | The prompt mentions the photo; both are gone |
