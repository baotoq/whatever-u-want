# Research: Meal Photos

**Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## R1. Where photos are stored

*Since 2026-12-29 photos are in Neon Object Storage: [feature 033](../033-photo-storage/research.md).*

**Decision**: in the existing Postgres, as `bytea` in a table of their own.

| Option | Free limit (vendor pages, 2026-12-22) | Verdict |
|---|---|---|
| Neon Postgres (in use) | 1 GB per project, 5 GB transfer a month | **Chosen**: no new service, key or SDK; a photo and its lock-in are deleted in one statement |
| Neon Object Storage | 5 GB per project, same transfer allowance | Second backing service; constitution II allows only Postgres in this phase. The way out if space runs short |
| Vercel Blob | 1 GB, 2,000 advanced operations; over the limit "you lose access to Blob and must wait 30 days" | A lockout would hide every photo; no Go SDK documented |
| Cloudflare R2 | 10 GB | A new account with a checkout; whether a card is needed is not stated |
| Supabase | 1 GB files | Pauses after a week without use |

**Space**: see R2. At about 160 KB a day, a year is about 60 MB, so 750 MB lasts more than 10 years. Even at the
500 KB limit every day it is 4 years; that would need every photo to be extreme.

**Guard**: photos may use at most **750 MB**. Neon's limit covers the whole database, so filling it would also stop
adding places (FR-017). An upload that would pass the cap is refused.

**Transfer**: a full page of 30 small versions is about 0.4 MB, so 5 GB covers thousands of views a month.

## R2. Making photos small, on the phone

**Decision**: draw the photo on a canvas and export JPEG: 1600 px at quality 0.8, and a 320 px small version at 0.7. If
the large one is over 500 KB, retry at 0.65 and then 0.5. No library.

Measured in Chromium with 8 images of up to 4000 px (0.9–2.4 MB):

| | Range |
|---|---|
| Large version | 80–287 KB, average 140 KB |
| Small version | 8–24 KB |
| Time | 49–78 ms on a laptop |

The images were macOS stock pictures. Photos from a phone in a dim restaurant are noisier and will be larger, maybe two
or three times; that is a guess until tried (quickstart).

- JPEG, not WebP: every browser can write it from a canvas; Safari has not always done so for WebP.
- Drawing on a canvas applies the photo's rotation and drops all metadata.
- HEIC: Safari can read it. Where the browser cannot, decoding fails and the app says the photo cannot be used.

## R3. The server does not trust the phone

**Decision**: decode and re-encode both versions with Go's `image/jpeg`.

- Proves that it is a real JPEG (FR-006) and drops location and phone details whatever was sent (FR-005).
- Dimensions are read first; more than 1600 px (320 for the small one) is refused before the pixels are unpacked.
- Measured: 23–45 ms per photo, and the file grows by 4–20%. Quality 82.
- Body limit 1.2 MB, large version at most 500 KB as sent and 600 KB as stored. Vercel accepts 4.5 MB.

**Alternative**: cutting out the metadata segments keeps the exact pixels but needs a hand-written parser.

## R4. Go routes and binary data

**Verified**: a temporary Go handler took a multipart `PUT` and answered with JPEG bytes, in `next dev` and in a
production build; the browser could decode all 8 answers in both. **Not tried on Vercel**; the first deploy does that.

## R5. Addresses and caching

**Decision**: every stored photo has its own random ID, new on each replacement, and is served at `/api/photos/{id}` to
signed-in partners with `Cache-Control: no-store`.

- A replaced or removed photo's address answers 404 at once (FR-013).
- `no-store` leaves nothing on the phone after signing out (FR-015). A long cache would be faster but would keep photos
  readable on a signed-out phone.
- The cost is loading small versions again on each visit, about 0.4 MB for 30, only for those scrolled into view.
- The service worker of feature 007 does not touch `/api`, so nothing changes there. Offline shows a placeholder.

## R6. Two people at once

**Decision**: a transaction locks the lock-in row, deletes the old photo and inserts the new one. The later one wins, and
a lock-in deleted meanwhile gives 404. The foreign key deletes the photo with the lock-in.

## R7. Keeping the bytes out of normal reads

ent selects every column by default. The history and place queries must name the columns without the two image fields; a
test checks that the history still answers with photo data present, and review checks the query.
