# Research: Places Near Me

**Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## R1. Where a place's position can come from

Measured on Google Maps links found in public GitHub files that contain both a place ID and the true position.

### Address search (the spec's first idea): rejected

22 addresses in Ho Chi Minh City, searched with Nominatim the way feature 003 does it:

| Distance from the true position | Count |
|---|---|
| ≤ 300 m | 3 |
| ≤ 1 km | 6 |
| more than 1 km (up to 9.7 km) | 12 |
| not found | 4 |

House numbers are mostly unknown to it. It then answers with something else that has a similar name or sits in the same
ward. Good enough for a district, useless for a distance.

### Position inside the place ID: half right

The first half of Google's place ID (`0x31752f…:0x…`) is a map cell number (S2). It can be turned into a position with
arithmetic alone: no request, no key. Google does not document this.

| Links in the 25 known districts | Within 1 km | Wrong by more |
|---|---|---|
| All 140 | 62 (44%) | 78 |
| Only those whose cell is in the place's own district: 75 | 60 (80%), 57 of them within 300 m | 15 (20%), up to 7 km |

So it is either very good or plainly wrong, and the district check removes most wrong ones but not all. The sample is
every kind of place, not only restaurants.

### Decision

| Source | Kind | When |
|---|---|---|
| A partner taps "Đang ở quán này" | exact | wins over everything |
| The link contains a position (browser share, dropped pin) | exact | feature 003 already reads it |
| Place ID, only when its cell lies in the place's own district | approximate, shown "khoảng" | about half of the links from phones; **1 in 5 is wrong** |
| Otherwise | none | listed under "Chưa có vị trí" |

An approximate position always shows the place's area beside it, and the detail view offers "Sai vị trí", which drops it
for good.

**Consequence**: the spec's first targets (14 of 20 links, none more than 1 km off) could not be met. The owner accepted the
estimates; SC-003 and SC-004 were lowered.

**Not tried**: reading Google's page (feature 003 found no position in it, and it is against its terms); paid services
(constitution IV).

## R2. Reading the cell number

**Decision**: about 60 lines of Go in `internal/districts`, tested against known pairs. The library `golang/geo` would do
it too, but a new dependency for one function needs the owner's approval and brings nothing more.

## R3. Distance on the phone

**Decision**: the server sends each place's position with the place; the phone gets its own location and computes
straight-line distances. The partner's location never leaves the phone (FR-007), and the list works offline because the
stored list of feature 007 carries the positions too. A few hundred places sort in well under a millisecond.

**Location request**: `getCurrentPosition` with high accuracy, 10 s limit, a result up to 60 s old accepted. No
`watchPosition` (FR-008). iOS and Android ask the partner the first time.

## R4. Picker limit

**Decision**: the phone works out which places are near and sends their IDs as `within`; the server chooses among them
with the usual chances.

- The location itself is not sent. A list of near places does hint at the neighbourhood; it is not stored or logged.
- An empty list means "none near" and is answered on the phone without a request.
- Choosing on the phone would hide even that, but would need the picker's chances twice.
- The list is at most 500 IDs, as `exclude` has today.

## R5. Old places

**Decision**: one endpoint finds the position of one place; the phone calls it for each place in turn and shows progress.
No job, and an interruption loses nothing.

- With a stored place ID and no short link to follow, it costs nothing.
- A short link has to be followed once, which counts toward feature 003's limit of 30 an hour. When it is reached, the app
  says when to continue.

## R6. Tests without a real phone

Playwright can set the browser's location, refuse it and move it, so every story gets an end-to-end test. No test calls
Google: the links used contain their position or place ID.
