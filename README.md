# Ăn gì cũng được 🙃

*(trừ mấy chỗ đã chê)*

A private PWA for a couple to keep the places they want to eat at, the ones they have been to, and
the ones one of them has rejected, with who rejected it and why. A place goes from "Muốn thử" to "Đã đi"
to "Quán quen" (a regular) with one tap, and the list and the picker can be limited to any of these. When neither wants to decide,
"Hôm nay ăn gì?" picks a random place (never a rejected one), lets either partner skip it, and
locks in today's pick. When one of them already knows where to go, "Chọn quán" jumps to the search box over the list, and a place's own page
locks it in. "Đang thèm gì?" on the home screen goes straight to a place for one of twelve cravings (soup, rice,
a light bite, seafood, Japanese, coffee and so on), told from its name, dishes and tags by word lists.
Places picked in the last 28 days come up half as often, and places they
have been to but not picked for over 60 days come up twice as often and are listed under
"Nhớ quán cũ". "Lịch sử ăn uống" lists every lock-in by day with a small monthly summary, and
either partner can delete a wrong one. Each lock-in can carry one photo, shrunk on the phone,
stripped of location data and stored in a private Neon bucket (or in Postgres where none is set up), from the home screen or the
history, and a place shows the photos of past meals there. The home screen has one place ready for the next date, about once a week
and the same for both, on the day they usually go; one tap locks it in or changes it. Locked in ahead,
it becomes that day's meal by itself, and the day after, a place they wanted to try counts as "Đã đi"
unless they say they did not go. On the day itself, up to two saved places close by are listed under it,
in case it is closed or full; one tap goes there instead. A saved café or dessert place close by is named
for after the meal, and those are no longer drawn as the meal itself. Kinds of food from the last three dates come up less, and the food
fits lunch or dinner. A weekly event can be added to the phone's calendar. Each partner can rate the
last date with one tap; places both like come up twice as often, places one dislikes half as often. "Gần đây" lists places by distance from the phone, whose location is
not sent to the server, and the picker can be limited to 1, 3 or 5 km; a place's position comes from
its Maps link, as an estimate from the place ID in it, or from a partner standing there. "Bản đồ" shows every place with a
position on a map and lists the ones without. Pasting a Google
Maps link fills in the place's name and, for Ho Chi Minh City and Đà Lạt, its district as it was
before the 2025 reform, and warns when the place is already on the list. A TikTok link
fills in tags, dishes, area and note from the public caption and the location tagged on the video,
by word lists and without AI, and warns when the video is already saved. Once the app has been opened
online, the list and every place can be viewed with no connection, marked as offline and read only.
"Dán link" on the home screen shows the place behind a copied TikTok or Google Maps link, with a few tags to tap
such as "đồ ngọt" or "vỉa hè", and saves it with "Lưu quán", with the video's cover as its picture; a tap first makes it a shopping place or a cinema instead; the couple's own latest meal photo replaces it. On an iPhone, the shortcut
"Lưu quán" saves at once from the share sheet of TikTok or Google Maps, without opening the app.
"Rạp phim" keeps the cinemas they go to, what each is like, and the seats they had with how those were (good, too close,
too far, off to the side); it then says which seats to book next time, room by room. Cinemas are never suggested for a meal.
"Quán mới tuần này" shows the newest videos of one TikTok reviewer the couple follows, another one each week and the
same for both, in TikTok's own creator embed; either partner adds and removes reviewers. The app is in Vietnamese
or English, switched with the button in the header and remembered per phone. A place can have
several branches, each with its own area and Maps link: the area filter, the distances, the map and "Mở Google Maps" use all of them.
"Shopping" on the home screen keeps places to shop at the same way, with their own list, map and tags; they never come up for a meal.

- **Stack**: Next.js 16.5 with a Go Route Handler (`app/api/[...path]/route.go`, routing in
  `internal/api`), ent on Postgres (pgx),
  TanStack Query and Form, shadcn/ui.
- **Hosting**: Vercel Hobby and Neon free tier (Postgres and Object Storage).
- **Specs**: [001 places management](specs/001-places-management/spec.md),
  [002 meal picker](specs/002-meal-picker/spec.md),
  [003 Maps link autofill](specs/003-maps-link-autofill/spec.md),
  [004 long time no see](specs/004-long-time-no-see/spec.md) and
  [005 meal history](specs/005-meal-history/spec.md),
  [006 share from other apps](specs/006-share-target/spec.md) (removed),
  [007 offline viewing](specs/007-offline-view/spec.md),
  [008 TikTok link autofill](specs/008-tiktok-link-autofill/spec.md),
  [009 meal photos](specs/009-meal-photos/spec.md),
  [010 places near me](specs/010-nearby-places/spec.md),
  [011 a place ready on opening](specs/011-ready-suggestion/spec.md),
  [012 one-tap rating](specs/012-one-tap-rating/spec.md),
  [013 paste to save](specs/013-paste-to-save/spec.md),
  [014 the app tidies up by itself](specs/014-self-tidy/spec.md),
  [015 the app learns the couple's taste](specs/015-learned-taste/spec.md),
  [016 the place for this week's date](specs/016-weekly-date/spec.md),
  [017 a backup place near the date](specs/017-backup-place/spec.md),
  [018 save a place from the share button](specs/018-save-from-share/spec.md),
  [019 where to go after the meal](specs/019-after-the-meal/spec.md),
  [020 new places this week](specs/020-new-places-corner/spec.md),
  [021 two languages](specs/021-two-languages/spec.md),
  [022 what are you craving](specs/022-cravings/spec.md),
  [023 map of saved places](specs/023-places-map/spec.md),
  [024 regulars](specs/024-regulars/spec.md),
  [025 one look for the whole app](specs/025-luma-look/spec.md),
  [026 20 more ready-made tags](specs/026-more-ready-made-tags/spec.md),
  [027 chosen tags stay](specs/027-tags-stay/spec.md),
  [028 the save button stays on the screen](specs/028-save-bar/spec.md),
  [029 an open app gets new versions](specs/029-fresh-version/spec.md),
  [030 going back goes back](specs/030-going-back/spec.md),
  [031 unsaved text is not lost](specs/031-unsaved-text/spec.md),
  [032 branches of a place](specs/032-branches/spec.md),
  [033 photos in their own storage](specs/033-photo-storage/spec.md),
  [034 a place's own photo](specs/034-place-photo/spec.md),
  [035 review before saving a pasted link](specs/035-review-before-save/spec.md),
  [036 choosing a place yourself](specs/036-choose-a-place/spec.md),
  [037 dishes picked from a list](specs/037-dish-picker/spec.md),
  [038 a corner for shopping](specs/038-shopping/spec.md),
  [039 cinemas and good seats](specs/039-cinema-seats/spec.md),
  [040 several photos per place, and the camera](specs/040-several-place-photos/spec.md) and
  [041 a pasted link as a shop or a cinema](specs/041-paste-as/spec.md), built with Spec Kit.
  The specs of 024 to 031 were written after the code.
  Project rules live in the [constitution](.specify/memory/constitution.md).

## Local setup

Requirements: [mise](https://mise.jdx.dev) and Podman or Docker with compose.

```bash
mise install
pnpm install
go mod download
podman compose up -d
cp .env.example .env.local
```

`.env.local` holds `DATABASE_URL` and `DATABASE_URL_UNPOOLED`. Next.js loads it for the dev
server; the Go commands below read the process environment, so load it into the shell first:

```bash
set -a; . ./.env.local; set +a
pnpm db:migrate
go run ./cmd/partners set 1 "Anh"
go run ./cmd/partners set 2 "Em"
pnpm dev
```

Open <http://localhost:3000> and sign in with one of the passcodes.

## Partners and passcodes

There is no sign-up. The two partners are slots `1` and `2`, set with:

```bash
go run ./cmd/partners set <1|2> "<display name>"
```

The command asks for the passcode twice without echoing it (or reads two lines from stdin when it
is not a terminal). Passcodes are at least 6 characters, must differ between partners, and only
their Argon2id hash is stored. Running the command again for a slot changes its name and
passcode.

## Migrations

Schema lives in `ent/schema`. Versioned SQL migrations live in `ent/migrate/migrations`
(golang-migrate format, checked by `atlas.sum`).

| Command | What it does |
|---|---|
| `go generate ./ent` | Regenerate the ent client after a schema change |
| `go run ./cmd/migrate diff <name>` | Write a migration for the schema change (uses a scratch database) |
| `go run ./cmd/migrate new <name>` | Write an empty migration for hand-written SQL |
| `go run ./cmd/migrate rehash` | Update `atlas.sum` after editing a migration |
| `pnpm db:migrate` | Apply pending migrations (`DATABASE_URL_UNPOOLED`, else `DATABASE_URL`) |

`pnpm build` applies migrations before `next build`, so every Vercel deploy migrates its own
database first.

## Checks

```bash
pnpm go:vet
pnpm go:test
pnpm lint
pnpm build
```

`pnpm go:test` needs the compose Postgres; integration tests create and drop their own
databases. Plain `go vet ./...`, `go test ./...` and `go mod tidy` fail on dynamic route folders
such as `app/api/[...path]`, which are not valid Go import paths; the scripts skip them, `pnpm
build` compiles them, and `go mod tidy -e` works.

## End-to-end smoke test

```bash
pnpm exec playwright install chromium
pnpm test:e2e
```

Playwright (`e2e/`, `playwright.config.ts`) covers sign-in, adding a place and blacklisting it,
the picker (filter, skip, undo, lock in), a craving tapped on the home screen, and pasting a full Maps link (filled in, duplicate
warning; no network call), a TikTok link (answer stubbed) and the history (a lock-in shows under today, then is deleted) the card for the next date on two phones, locking in ahead, the day sheet with its calendar links and the line about the last date, swapping a closed place for one nearby, the café named for after the meal, ratings by both partners, saving from a copied link, saving from another app with a share key, the prices above 500k, the shopping corner (kept apart from places to eat at), the reviewer of the week (TikTok's page stubbed), the nearby list, positions and the distance limit (with a location set by the test), a meal photo (added after a failed try, shown on the place, removed) and "Nhớ quán cũ" (a place 61 days old shows, one 60 days old does not) on a
phone-sized Chromium. Global setup drops and recreates the local `whatever_u_want_e2e`
database (it refuses any non-local host), migrates it and sets two test partners, then starts
`next dev` on port 3100 against it, building into `.next-e2e` so it can run next to your own
`pnpm dev`. Your dev database and server on port 3000 are not touched.

A second project, `production`, runs `e2e/offline.spec.ts` against a
production build (`next build` + `next start` on port 3101, `.next-e2e-offline`), because the
service worker only registers in production builds: offline reload, the same filter results
offline as online, signing out offline, the nearby list, the card for the next date and today's backups.

## Offline viewing

`scripts/build-sw.mjs` writes `public/sw.js` (not committed) from `scripts/sw.template.js` with a
build ID, and `pnpm build` runs it before `next build`, so every deploy installs a new service
worker. The worker caches the app's static pages and build files only, never API data. The data
for offline use is one snapshot from `GET /api/offline/snapshot`, kept in `localStorage` and
removed on sign-out or when the session has expired. Place details live at `/place?id=` so one
cached page serves every place; `/places/{id}` forwards there. To check offline behaviour locally
use `pnpm build && pnpm start`, not `pnpm dev`.

## Languages

All texts are in `messages/vi.tsx` and `messages/en.tsx`. Add a text to both; `tsc` and `pnpm build` fail when one is missing.
Components read them with `useT()` (`lib/i18n.ts`). The pages are cached for offline use, so the choice lives in
`localStorage`, not in the address. The shortcut below and the server's answers to it are in Vietnamese only.

## Shortcut "Lưu quán"

iPhones do not offer web apps in the share sheet, so an Apple shortcut sends what was shared to `POST /api/share`.
Each partner makes a key for it under "Dán link" → "Lưu thẳng từ nút Chia sẻ"; it can only add places, and only
its SHA-256 is stored. `public/luu-quan.shortcut` holds the app's address and no key. iPhones take signed
shortcuts only, so it is built and signed on a Mac (Apple receives a copy). That is needed again when the
address changes, and before 18 January 2028, when the certificate of the signature ends:

```bash
node scripts/build-shortcut.mjs https://<app> luu-quan.unsigned.shortcut
shortcuts sign --mode anyone --input luu-quan.unsigned.shortcut --output public/luu-quan.shortcut
```

## Deploy (Vercel and Neon)

1. Push the repository to GitHub and import it in Vercel. The `build` script downloads Go
   modules, migrates, then runs `next build`.
2. Add the Neon integration from the Vercel marketplace with **preview branches** enabled. It
   injects `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` for each environment.
3. Deploy, then set the partners once against the production database from a fresh shell.
   `cmd/partners` prefers `DATABASE_URL_UNPOOLED`, so set that one; `read -rs` keeps the
   connection string out of the shell history:

   ```bash
   read -rs DATABASE_URL_UNPOOLED && export DATABASE_URL_UNPOOLED
   go run ./cmd/partners set 1 "Anh"
   go run ./cmd/partners set 2 "Em"
   ```

   Paste the production `DATABASE_URL_UNPOOLED` from Vercel at the first prompt. Do not reuse
   the passcodes from `internal/auth/auth_test.go`.
4. Check `https://<app>/api/health` returns `{"status":"ok"}`, sign in on a phone, and use
   "Add to Home Screen" to install it.
5. For meal photos outside the database, create the bucket as in
   [033 quickstart](specs/033-photo-storage/quickstart.md). Without it they are kept in Postgres.

## Data sources

- District boundaries in `internal/districts/districts.json`: [geoBoundaries](https://www.geoboundaries.org)
  VNM ADM2 (OCHA ROAP, Government of Viet Nam, 2020), licensed
  [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). Regenerate with
  `go run ./cmd/districts <geoBoundaries-VNM-ADM2.geojson> internal/districts/districts.json`.
- Addresses without a district are located with [Nominatim](https://nominatim.org) on
  OpenStreetMap data, © OpenStreetMap contributors, under its
  [usage policy](https://operations.osmfoundation.org/policies/nominatim/).
- Map tiles come from [OpenFreeMap](https://openfreemap.org), © OpenMapTiles, on OpenStreetMap data.
