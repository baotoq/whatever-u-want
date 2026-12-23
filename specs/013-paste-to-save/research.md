# Research: Paste to Save

**Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

## R1. Cover of a TikTok video

**Decision**: `video.originCover` from the page feature 008 already reads, downloaded and stored.

Measured on 5 videos:

| Field | Format | Size |
|---|---|---|
| `originCover` | JPEG, 540×960, 5 of 5 | 86–141 KB |
| `cover` | JPEG, about 1080×1920, 5 of 5 | 97–340 KB |
| `dynamicCover` | WebP in 4 of 5 | 140–242 KB |

- The addresses are signed and expire (here on 25 December, about two days later), so linking to them would break.
- Host `p16-` or `p19-common-sign.tiktokcdn.com`; only `https` and `*.tiktokcdn.com` are fetched, without redirects, at most 1 MB.
- oEmbed gives no picture any more.
- JPEG needs no new library in Go. The small version is made on the server by averaging pixels.
- Not tried from Vercel; the page itself answers there (feature 008 R2). Without a picture the place is still saved.

## R2. Picture from Google Maps

**Decision**: none. The redirect of a link carries no picture, Google's photo service is billed, and reading its pages is against
its terms (feature 003 R1). A place from Maps shows the couple's first meal photo.

## R3. Reading the clipboard

**Decision**: `navigator.clipboard.readText()` on tap. iPhones show their own "Dán" bubble once more; that cannot be avoided. If
it is refused, empty or without a link, a field opens.

## R4. One request on the server

**Decision**: `POST /api/quick-add` reads the link, checks for duplicates, saves and stores the cover. The existing lookups are
used as they are, with their limits. Undo is the existing removal, so a mistake can also be restored for 30 days.

A TikTok link goes into the note, not into the Maps field; the detail view gets a "Xem TikTok" button.

## R5. Which picture

**Decision**: every place object carries the address of one picture, found with one query for the whole list. Space: about 115 KB
per TikTok place, a few hundred places stay under 50 MB. Covers stop being stored at 100 MB.
