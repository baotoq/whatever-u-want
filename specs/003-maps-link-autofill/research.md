# Research: Fill a Place From a Google Maps Link

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

No new dependency is needed: the lookup uses `net/http`, `net/url`, `encoding/json` and `embed`
from the Go standard library. The findings below come from resolving 163 real
`maps.app.goo.gl` links to places in Ho Chi Minh City and Đà Lạt (collected from public GitHub
code, 2026-12-20) and from two test calls to Nominatim.

## R1. What a Maps link resolves to

- **Finding**: a short link answers `302` with a `Location` that already holds everything the
  page would. Four shapes were seen:

  | Shape | Seen from | Name | Address | Coordinates | Google place ID |
  |---|---|---|---|---|---|
  | `www.google.com/maps/place/<name>/@<viewport>/data=…!1s<id>…!3d<lat>!4d<lng>` | browser share | path | no | `!3d!4d` | `!1s` |
  | `maps.google.com/?q=<name>, <address>&ftid=<id>` | iPhone app (`g_st=ic`, `ipc`) | `q` | `q` | no | `ftid` |
  | `www.google.com/maps/place/<name>, <address>/data=…!1s<id>…` | Android app (`g_st=aw`) | path | path | no | `!1s` |
  | `…/maps/search/<lat>,<lng>` or `?q=<lat>,<lng>` | dropped pin | no | no | yes | no |

  Street View links (`/maps/@…,3a,…`) and area pages (`/maps/place/District+5,…`) also occur and
  are not restaurants.
- **Decision**: read only the redirect `Location`, never Google's HTML. Follow the short link
  hop by hop with redirects disabled in the HTTP client, at most 3 hops, `https` only, and stop as
  soon as a hop leaves the allowlist (`maps.app.goo.gl`, `goo.gl` with path `/maps…`,
  `maps.google.com`, `www.google.com` and `google.com` with path `/maps…`). Full links pasted from a
  browser are parsed with no network call at all.
- **Rationale**: the redirect is one small response with no body to read; the HTML is 790 KB of
  script with no coordinates in it (checked: a fetched place page contained neither the place's
  coordinates nor an `og:` tag with them). The allowlist per hop is what keeps the endpoint from
  fetching arbitrary URLs for whoever is signed in (FR-005).
- **Alternatives considered**: scraping the place page (large, brittle, against the grain of
  Google's terms); Google Places API (usage-billed, banned by Constitution IV).

## R2. Name

- **Decision**: from `q` or the `/place/` path segment, unescaped; when an address follows, the
  name is the text before the first comma. Trim, collapse spaces, cut to 120 characters (001's
  limit). A `q` or segment that is only coordinates yields no name.
- **Rationale**: matches every place link in the sample. Names that contain commas, or junk like
  "Bún đậu 1996, 358 Trần đại nghĩa" in a user-edited listing, are rare, and the field stays
  editable (FR-008).

## R3. Google place ID for duplicates

- **Decision**: the feature ID Google puts in `ftid=` or `!1s` (`0x<hex>:0x<hex>`) is the place's
  identity. It was present in 160 of 163 links (the three without were dropped pins and Street
  View). Store it lowercased on the place as `maps_place_id`; two places are the same when their
  IDs are equal.
- **Rationale**: exact, needs no outside call, and survives renames and branch suffixes. Different
  branches of a chain have different IDs (spec edge case).
- **Alternatives considered**: comparing coordinates within a radius: needs coordinates, which
  app shares do not carry (R1), and gives false matches in food courts and malls.

## R4. Area: districts before the 2025 reform

- **Finding**: since 2025-07-01 the free maps describe Ho Chi Minh City by new wards only.
  Nominatim reverse for Vincom Đồng Khởi returned "Phường Sài Gòn, Thành phố Hồ Chí Minh" with no
  district. The owner chose the pre-reform district (spec Clarifications).
- **Decision**: embed the pre-reform district boundaries for Ho Chi Minh City (24 districts as of
  2020, so "Quận 2" and "Quận 9" exist as people still say them) and Đà Lạt (1), and find the
  district with a point-in-polygon test in Go. A table maps the dataset's unaccented names to
  display names ("Quan 1" → "Quận 1", "Da Lat" → "Đà Lạt").
- **Source**: geoBoundaries VNM ADM2 (gbOpen), source OCHA ROAP / Government of Viet Nam, year
  represented 2020, licence CC BY 3.0 IGO. Attribution goes in the README. Selection is by name
  **and** a bounding box, because "Binh Tan" and "Tan Phu" also exist in other provinces.
- **Size**: the simplified geometry for these 25 districts is about 50 KB; the full-resolution
  subset is preferred if it stays under 1 MB, otherwise the simplified one (border error of a
  few hundred metres, acceptable for SC-002).
- **Measured**: all 151 links with coordinates fell inside one of the 25 districts' polygons, and
  for the 37 of them that also carried an address with a district, the polygon and the address
  agreed every time.
- **Alternatives considered**: new wards from Nominatim reverse (owner declined); a reverse
  geocoder at runtime for every link (slower, rate-limited, and still has no districts).

## R5. Area when the link has no coordinates

- **Decision**: two steps, in order:
  1. **Address text, no network.** Split the address on commas and match each segment, last to
     first, ignoring case and diacritics, against the 25 district names and their usual forms
     ("Quận 1", "Q.1", "Q1", "District 1", "Bình Thạnh", "Quận Bình Thạnh", "Đà Lạt",
     "Thành phố Đà Lạt", "TP. Đà Lạt"). Two kinds of segment are ambiguous and go to step 2:
     "Phường Bình Thạnh" and similar (new wards named after old districts), and "Thủ Đức",
     "Thành phố Thủ Đức", "TP. Thủ Đức", which since 2021 cover the old Quận 2, Quận 9 and Thủ Đức
     together (a probe address "Phường Phú Hữu, Thủ Đức" is in the old Quận 9).
  2. **Nominatim search** on the address without the name, restricted to Vietnam, then the
     polygon test of R4. If nothing is found, retry once without the first address segment (the
     house number or a building name), but only while a street or ward segment is left: a query
     reduced to city level ("Thủ Đức, Thành phố Hồ Chí Minh") returns the city's centre, so the
     lookup stops and leaves the area empty instead of guessing.
- **Measured** on the 11 app-style links in Ho Chi Minh City, with the rules above: step 1 found
  6 ("…, Phường Bến Thành, Quận 1, Hồ Chí Minh", "…, Phường 25, Bình Thạnh, …"), step 2 found 4
  ("219 Lý Tự Trọng, Bến Thành, Hồ Chí Minh" → Quận 1; "Đ. Lữ Gia, Phú Thọ" → Quận 11), all
  correct by street. The 11th ("Số 56 Đ. số 882, Phường Phú Hữu, Thủ Đức") is not found by
  Nominatim with its street or ward and gets no area; before the city-level stop it was wrongly
  put in Quận 2. So 10 of 11 right, 1 empty, 0 wrong. The Đà Lạt app address ("…, Phường 3,
  Thành phố Đà Lạt, Lâm Đồng") matches in step 1. A Lâm Đồng address outside Đà Lạt gives no area.
- **Nominatim terms**: at most one request per second for the whole app, an identifying
  `User-Agent` (`whatever-u-want/1.0 (+https://github.com/baotoq/whatever-u-want)`, never a
  personal email), results not used to build a database. Two partners adding a few places a week
  stay far below this; a process-wide limiter spaces calls by 1 s as a second guard.
- **Privacy**: Nominatim receives only the public address of the place (FR-017).

## R6. Time budget

- **Decision**: one `context.WithTimeout` of 4.5 s around the whole lookup; each redirect hop and
  each Nominatim call gets at most 2 s of it. When the budget runs out after the name is known,
  the lookup returns the name without an area instead of failing (FR-006).
- **Measured**: a redirect answered in 0.1–0.4 s from the development machine; Nominatim in 0.3–0.8 s. The Vercel
  function runs in `sin1`, closer to both.

## R7. Lookup quota per partner

- **Decision**: a `lookup_quota` row per partner holding a window start and a count, updated in a
  transaction (`SELECT … FOR UPDATE`): 30 outside lookups per partner per hour, then `429` with
  the time the window ends. Only lookups that reach the network count (a short link to resolve or
  a Nominatim call). Text with no Maps link and full links parsed locally are free, so typing or
  running the e2e test never uses up the quota.
- **Rationale**: serverless instances share nothing in memory, so the limit lives in Postgres,
  like the sign-in lockout from feature 001. 30 an hour is far above real use and far below what
  would bother Google or Nominatim.

## R8. Where the lookup runs and how the form uses it

- **Decision**: a new package `internal/mapslink` (parse, resolve, districts, geocode, lookup) and
  one endpoint `POST /api/maps/lookup` on the existing catch-all route. The form calls it only
  when the Maps field holds something matching the same Google Maps host pattern as `extract.go`
  (on paste at once, on typing after 600 ms), ignores a response that is not for the field's
  current value, and applies FR-007 by remembering the values it filled in: a field is replaced
  only while it is empty or still equal to the last filled value. When the response's `link`
  replaces pasted share text in the field, the form sets `lookupFor` to that link first, so the
  replacement does not start a second lookup.
- **Duplicate matches** come back in the same response (FR-012, FR-013), so the warning needs no
  second request. The edit form sends its own `placeId` so "Lấy từ link" never warns that a place
  duplicates itself.
- **Saving the place ID**: the form sends `mapsPlaceId` with create and update. The server
  accepts it only if it matches `^0x[0-9a-f]{1,16}:0x[0-9a-f]{1,16}$`; when the Maps link itself
  is a full link containing an ID, the server takes the ID from the link instead. When the link is
  cleared or changed without an ID, the stored ID is cleared, so an ID never outlives its link.
- **Alternatives considered**: resolving on save (makes saving depend on Google and Nominatim,
  breaks FR-009); a client-side fetch of the short link (blocked by CORS, and would leak the
  partner's IP to the geocoder).

## R9. Tests without the network

- **Decision**: the redirect URLs captured in this research become fixtures for table tests of
  the parser and the district lookup. `Resolve` is tested against `httptest` servers through an
  injected allowlist and transport (redirect chains, a hop to a foreign host, a loop, a slow hop).
  The e2e test pastes a full browser link with `!3d!4d`, which needs no network, so CI never
  calls Google or Nominatim.
