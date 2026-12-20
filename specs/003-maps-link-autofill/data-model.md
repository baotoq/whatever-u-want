# Data Model: Fill a Place From a Google Maps Link

**Feature**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

## Place (changed)

| Field | Type | Rules |
|---|---|---|
| `maps_place_id` | text, default `""` | Google's feature ID of the place the Maps link points to, `0x<hex>:0x<hex>`, lowercase. Empty when unknown. Not unique: duplicates are warned about, not blocked (FR-014). |

- Index `(maps_place_id)` for the duplicate lookup.
- Set from the link itself when it is a full link with an ID, otherwise from the `mapsPlaceId` the
  form sends after a lookup (validated by pattern). Cleared when the Maps link is cleared or
  replaced without an ID (research R8).
- Not shown in the UI and not part of list filters.

Migration: `ALTER TABLE places ADD COLUMN maps_place_id text NOT NULL DEFAULT ''` plus the index.
Existing places keep `""` until their link is read through "Lấy từ link" or a link change
(spec Assumptions).

## Lookup quota (new)

| Field | Type | Rules |
|---|---|---|
| `id` | int 1–2, PK | the partner's ID (like `signin_lock`, no foreign key); one row per partner, created on first lookup |
| `window_started_at` | timestamptz | start of the current one-hour window |
| `count` | int ≥ 0 | lookups in the current window |

- Only lookups that reach the network count (research R7). Such a lookup reads the row
  `FOR UPDATE`. If the window is older than 1 hour it restarts at `count = 1`; otherwise
  `count + 1`, and when that exceeds 30 the lookup is refused with the window's end time.
- No personal data; the row only counts.

## Link lookup (not stored)

The result of `POST /api/maps/lookup`:

| Field | Meaning |
|---|---|
| `link` | the Google Maps link found in the pasted text, or `null` |
| `name` | place name, or `null` |
| `area` | pre-reform district display name, in an existing place's spelling when one matches, or `null` |
| `mapsPlaceId` | Google feature ID, or `null` |
| `matches` | places with the same `maps_place_id`: active ones, and removed ones still restorable (≤ 30 days), except the place being edited |
| `reason` | why something is missing: `not_maps`, `not_a_place`, `unreachable`, `outside_area`, or `null` |

## District (embedded data)

Read-only, compiled into the Go binary from `internal/mapslink/districts.json`:

| Field | Meaning |
|---|---|
| `name` | display name ("Quận 1", "Bình Thạnh", "Đà Lạt") |
| `aliases` | folded text forms matched in addresses ("quan 1", "q.1", "district 1", …); none for "Thủ Đức", which is ambiguous since 2021 (research R5) |
| `polygons` | outer rings in lon/lat from geoBoundaries VNM ADM2 2020 |

25 districts: the 24 of Ho Chi Minh City as of 2020 and Đà Lạt.

## State on the form (client only)

| Value | Purpose |
|---|---|
| `filled` | the values the last lookup put in the name and area fields, so FR-007 can tell them from typed text |
| `lookupFor` | the Maps field value the running lookup belongs to; a response for an older value is dropped |
| `mapsPlaceId` | sent with save; cleared whenever the Maps field changes |
