# HTTP API Contract: Fill a Place From a Google Maps Link

**Feature**: [spec.md](../spec.md) | **Model**: [data-model.md](../data-model.md)

Same conventions as [feature 001](../../001-places-management/contracts/api.md): JSON in and out,
bodies limited to 64 KiB, unknown fields rejected, every endpoint needs the `wuw_session` cookie,
errors as `{"error", "fields"?}`. Served by the existing catch-all `app/api/[...path]/route.go`
through `internal/api`.

## Lookup

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `POST /api/maps/lookup` | `{"text": "<pasted text, ≤ 4000 chars>", "placeId"?: "<uuid of the place being edited>"}` | `200 <lookup>` | `422` empty or too long `text`, invalid `placeId`; `429 {"error":"too_many_lookups","retryAt":"<time>"}` after 30 outside lookups by this partner in an hour |

```json
{
  "link": "https://maps.app.goo.gl/AbC123",
  "name": "Pizza 4P's Bến Thành",
  "area": "Quận 1",
  "mapsPlaceId": "0x31752f4649e7ca29:0x55f531b6120cae3b",
  "matches": [
    {
      "id": "0194a1b2-...",
      "name": "Pizza 4P's",
      "status": "blacklisted",
      "removedAt": null,
      "blacklist": {"by": {"id": 2, "displayName": "Em"}, "reason": "đông quá"}
    }
  ],
  "reason": null
}
```

- `link`: the first Google Maps link found in `text` (the rest of the text is dropped, FR-003).
  `null` with `reason: "not_maps"` when there is none; no outside call is made then (FR-002).
- `name`, `area`, `mapsPlaceId` are each `null` when not found. `reason` explains the most
  important gap:
  - `not_a_place`: the link is a search, directions, Street View or an area, not one place.
  - `unreachable`: the short link did not answer in time, answered with an error, or redirected
    outside Google Maps (FR-005). Nothing else is filled.
  - `outside_area`: the place is outside Ho Chi Minh City and Đà Lạt, so `area` is `null` by
    design; `name` is still filled.
- `area` uses an existing place's spelling when its folded form matches (FR-004).
- `matches`: places with the same `mapsPlaceId` that are not removed, or were removed at most 30
  days ago, other than `placeId`. `blacklist` is present only for blacklisted places. Empty when
  `mapsPlaceId` is `null`.
- Only lookups that call out (resolving a short link, Nominatim) count toward the quota; `not_maps`
  and full links parsed locally do not.
- The lookup answers within 5 s (research R6). It never writes to `places`.
- Never cached: `Cache-Control: no-store`.

## Place changes (additive)

| Method & path | Change |
|---|---|
| `POST /api/places` | optional `"mapsPlaceId": "0x…:0x…"`; `422` (`fields.mapsPlaceId = "invalid"`) if it does not match the pattern |
| `PATCH /api/places/{id}` | same optional field; when `mapsUrl` changes and `mapsPlaceId` is not sent, the stored ID is cleared |

- When `mapsUrl` is a full link that contains a place ID, the server stores that ID and ignores
  `mapsPlaceId`.
- The place object does not expose `mapsPlaceId`; nothing in the UI shows it.
