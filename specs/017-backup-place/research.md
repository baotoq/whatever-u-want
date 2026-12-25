# Research: A Backup Place Near the Date

No outside service and no new dependency; design decisions only.

## R1. Which places

- Distance is taken from the place of the meal. Its position is already stored (feature 010) and needs no permission; the phone's location
  would never leave the phone, so the server could not use it.
- Only about half of the links shared from phones give a position (feature 010), and TikTok links give none. The area is filled in for more
  places since feature 014, so it takes the lines that are left. A place that has a distance but is further than 3 km is not listed
  through its area.
- 3 km is the middle limit of the picker. Rejected: the picker's random draw. In front of a closed door the closest place is the best one.
- Rejected: opening hours. Google's need its billed Places API, which constitution IV rules out.

## R2. Worked out on every read

A few hundred places, two short queries, only on days with a meal. Storing them would need updates whenever a place, rating or position changes.
They are part of `GET /api/today`, so both phones, the stored list for offline use and the answer to every tap have the same ones.

## R3. Switching is another lock-in

The day's last lock-in already is its meal (features 002 and 011). "Qua đây" adds one, with lunch or dinner of the one it replaces, so the
usual meal is guessed right later. The request names the lock-in it replaces: when that is no longer the current one, nothing happens.
"Hoàn tác" deletes the new one, which the history can do already.

Places saved from TikTok have no Maps link, but a couple in front of a closed door needs the way. The button then opens
[Google's search link](https://developers.google.com/maps/documentation/urls/get-started#search-action) with name and area; it needs no key.

## R4. Replaced lock-ins

Since feature 011 a replaced lock-in gets the outcome `skipped` the next day, but "recently eaten" still counted it for 28 days. A closed place
would then come up half as often although nobody ate there. The last lock-in of a place now leaves those out, in the picker, "Nhớ quán cũ" and
the detail view. The history still lists them.

Lock-ins from before feature 011 all have that outcome, so it only counts together with a later lock-in on the same day.
