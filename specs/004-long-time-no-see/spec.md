# Feature Specification: "Lâu rồi chưa ăn"

**Feature Branch**: `004-long-time-no-see`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Lâu rồi chưa ăn. Picker ưu tiên những quán 'đã đi' mà hơn 30 ngày
chưa chốt, kèm danh sách 'nhớ quán cũ'. Chỉ cần dùng lại bảng picks."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Bring back old favourites in the picker (Priority: P1)

The couple has a handful of places they loved but have not been back to in weeks; the picker
keeps surfacing new "want to try" places and recent ones instead. With this feature, when a
partner taps "Hôm nay ăn gì?", a "been there" place that has not been locked in for more than 30
days is more likely to come up. When it does, the suggestion says so, for example
"Lâu rồi chưa ăn · 45 ngày".

**Why this priority**: This is the core of the feature: the picker should remind the couple of
places they already know they like. It changes only the chances inside the existing picker, so it
ships on its own with no new screen.

**Independent Test**: With 10 eligible places, 2 of them "been there" and last locked in 40 days
ago, run the picker 1,000 times and confirm each of those 2 places comes up about twice as often
as each of the other 8, and that their suggestions carry the "Lâu rồi chưa ăn" label.

**Acceptance Scenarios**:

1. **Given** a "been there" place last locked in more than 30 days ago, **When** the picker runs,
   **Then** that place is twice as likely to be suggested as a place with normal chance.
2. **Given** a "been there" place that has never been locked in and was added to the list more
   than 30 days ago, **When** the picker runs, **Then** it gets the same higher chance.
3. **Given** a "want to try" place that has not been locked in for more than 30 days, **When** the
   picker runs, **Then** its chance is unchanged (normal).
4. **Given** a place locked in within the last 7 days, **When** the picker runs, **Then** it keeps
   the lower chance from feature 002, whatever its status.
5. **Given** a suggested place that has the higher chance, **When** it is shown, **Then** the
   suggestion shows "Lâu rồi chưa ăn" and the number of days since it was last locked in, or
   "Chưa chốt lần nào" if it has never been locked in.
6. **Given** blacklisted or removed places, **When** the picker runs, **Then** they are never
   suggested, however long ago they were locked in.

---

### User Story 2 - See the "Nhớ quán cũ" list (Priority: P2)

Sometimes the couple wants to choose themselves instead of rolling the dice, but they cannot
remember which old favourites they have neglected. A partner opens "Nhớ quán cũ" from the picker
or from the places list and sees every "been there" place not locked in for more than 30 days,
the longest-forgotten first, each with how long it has been.

**Why this priority**: It gives the couple a direct view of the same information the picker uses,
which helps when one random pick is not enough. The weighted picker already delivers value
without it.

**Independent Test**: With 3 "been there" places last locked in 35, 60 and 90 days ago, 1 locked
in 10 days ago, 1 blacklisted place last locked in 100 days ago and 1 "want to try" place, open
"Nhớ quán cũ" and confirm exactly the first 3 appear, in the order 90, 60, 35 days.

**Acceptance Scenarios**:

1. **Given** "been there" places with different last lock-in dates, **When** a partner opens
   "Nhớ quán cũ", **Then** only places last locked in more than 30 days ago (or never, if added
   more than 30 days ago) are shown, sorted by the longest gap first.
2. **Given** a place in the list, **When** it is shown, **Then** it shows the place's name, dishes,
   area, price level and "N ngày chưa ăn" or "Chưa chốt lần nào".
3. **Given** a blacklisted, removed or "want to try" place, **When** the list is opened, **Then**
   that place does not appear.
4. **Given** the picker or the places list, **When** a partner taps "Nhớ quán cũ", **Then** the list
   opens in one tap.
5. **Given** no place qualifies, **When** a partner opens "Nhớ quán cũ", **Then** the app says there
   is no old place to miss yet.
6. **Given** partner A and partner B, **When** each opens "Nhớ quán cũ" at the same time, **Then**
   both see the same places in the same order.

---

### User Story 3 - Lock in an old favourite from the list (Priority: P2)

Looking at "Nhớ quán cũ", the partners spot a place they miss and agree on it. One taps
"Chốt quán này" next to it, and it becomes today's pick exactly as if the picker had suggested
it. Or they tap the place to see its details or open it in Google Maps first.

**Why this priority**: Without a one-tap action the list is only a reminder; the couple would have
to go back to the picker and hope the place comes up. It reuses the lock-in from feature 002.

**Independent Test**: From "Nhớ quán cũ", lock in a place last picked 60 days ago; confirm it shows
as today's pick for both partners, records who locked it in, disappears from "Nhớ quán cũ", and
then has the lower 7-day chance in the picker.

**Acceptance Scenarios**:

1. **Given** a place in "Nhớ quán cũ", **When** a partner taps "Chốt quán này", **Then** a lock-in is
   saved with the place, the partner and the time, and both partners see it as today's pick.
2. **Given** a place was just locked in from the list, **When** the list is shown again, **Then**
   that place no longer appears.
3. **Given** a place in the list, **When** a partner taps its name, **Then** the place's detail view
   opens; **When** they tap its Maps link, **Then** the location opens in Google Maps.
4. **Given** a place was blacklisted or removed by the other partner while the list is open,
   **When** a partner tries to lock it in, **Then** the lock-in is refused and the list refreshes.

---

### Edge Cases

- A long-unpicked place is locked in from the picker: it leaves "Nhớ quán cũ" at once and gets the
  lower 7-day chance for the next week.
- A place was locked in while it was "want to try" 40 days ago and has since been marked "been
  there": its gap counts from that lock-in, so it gets the higher chance and appears in the list.
- A "been there" place was added to the list less than 30 days ago and never locked in: it gets
  normal chance and does not appear in the list until 30 days after it was added.
- A blacklisted place is restored to "been there": its gap counts from its last lock-in (or its
  added date), as if it had never been blacklisted.
- A removed place is restored within 30 days: it behaves like any other place again.
- Every eligible place qualifies as long unpicked: all have the same higher chance, so the pick is
  effectively uniform among them.
- Active picker filters still apply: a long-unpicked place outside the filters is not suggested,
  even though it appears in "Nhớ quán cũ".
- A place's last lock-in is exactly 30 days ago: it is not yet long unpicked; it qualifies the
  next day.
- Pick history only exists since feature 002 shipped: places visited before then count as never
  locked in, and their gap starts from when they were added to the list.

## Requirements *(mandatory)*

### Functional Requirements

**Long-unpicked places**

- **FR-001**: A place MUST count as long unpicked when its status is "been there", it is not
  removed, and more than 30 days have passed since its most recent lock-in by either partner.
- **FR-002**: A "been there" place that has never been locked in MUST count as long unpicked when
  more than 30 days have passed since it was added to the list.
- **FR-003**: Days MUST be counted as calendar days in the Vietnam time zone, the same way feature
  002 decides "today".
- **FR-004**: Whether a place is long unpicked MUST be derived from the existing lock-in history
  and the place's own data, so both partners always get the same answer.

**Picker chances**

- **FR-005**: In the picker, a long-unpicked place MUST be twice as likely to be suggested as a
  place with normal chance.
- **FR-006**: Places locked in within the last 7 days MUST keep half the normal chance, as in
  feature 002.
- **FR-007**: All other eligible places, including every "want to try" place, MUST keep normal
  chance.
- **FR-008**: The higher chance MUST NOT change who is eligible: blacklisted and removed places,
  places outside the active filters, and places skipped in the current round MUST still be
  excluded.
- **FR-009**: A suggestion of a long-unpicked place MUST show "Lâu rồi chưa ăn" with the number of
  days since its last lock-in, or "Chưa chốt lần nào" if it has none.

**"Nhớ quán cũ" list**

- **FR-010**: The app MUST provide a "Nhớ quán cũ" list containing every long-unpicked place, and
  no other place.
- **FR-011**: The list MUST be sorted by the longest gap first; ties MUST be broken by place name.
- **FR-012**: Each entry MUST show the place's name, dishes, area, price level, its Maps link if
  present, and the number of days since its last lock-in or "Chưa chốt lần nào".
- **FR-013**: The list MUST be reachable in one tap from the picker and from the places list.
- **FR-014**: When no place qualifies, the list MUST say so instead of showing an empty screen.

**Acting from the list**

- **FR-015**: A partner MUST be able to lock in a place from the list in one tap. The lock-in MUST
  be stored and treated exactly like a lock-in from the picker: place, partner and time, today's
  pick for both partners, and the "last picked" info on the place.
- **FR-016**: A partner MUST be able to open a listed place's detail view and its Maps link.
- **FR-017**: A blacklisted or removed place MUST NOT be lockable from the list.

**Access and usability**

- **FR-018**: The list and the picker labels MUST be available only to signed-in partners.
- **FR-019**: Both partners MUST see the same list, in the same order, at the same moment.
- **FR-020**: The list MUST be usable one-handed on a phone.

### Key Entities

- **Pick**: as defined in feature 002 (place, partner, time). This feature only reads pick
  history to find each place's most recent lock-in, and adds picks when a place is locked in from
  the list.
- **Place**: as defined in feature 001; this feature reads its status, removed state and the date
  it was added.
- **Long-unpicked place**: not stored; a "been there" place whose last lock-in (or, if never
  locked in, its added date) is more than 30 days ago. Feeds the picker's higher chance and the
  "Nhớ quán cũ" list.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With 10 eligible places, 2 of them long unpicked and none locked in recently, over
  1,000 picks each long-unpicked place is suggested between 13% and 21% of the time (expected
  about 16.7%), and each other place between 5% and 11% (expected about 8.3%).
- **SC-002**: Out of 1,000 picks, 0 suggestions are blacklisted or removed places, whatever their
  lock-in history.
- **SC-003**: "Nhớ quán cũ" opens and shows its places within 1 second for a list of several
  hundred places.
- **SC-004**: From "Nhớ quán cũ", locking in a place takes 1 tap, and the place shows as today's pick
  on the other partner's phone the next time they open the picker.
- **SC-005**: In the first two months, at least 3 lock-ins are of places that were long unpicked at
  the time.
- **SC-006**: Running the feature costs nothing per month.

## Assumptions

- "Long time" means more than 30 days, from the feature description. Like the 7-day window in
  feature 002, it can be tuned later without changing the feature's shape.
- The higher chance is double the normal chance, mirroring the half chance for recent picks in
  feature 002. The resulting weights are: recent pick 1, normal 2, long unpicked 4.
- Pick history starts when feature 002 shipped, and the app does not record when a place was
  marked "been there". A "been there" place never locked in therefore counts from the date it was
  added to the list. This is fair for places added long ago (they get the boost) and avoids
  boosting a place added and marked "been there" last week.
- Only "been there" places get the higher chance. "Want to try" places are already the couple's
  queue of new places and keep normal chance, so the feature does not crowd them out.
- Any lock-in counts, whichever partner made it; the feature treats the couple's history as one.
  This keeps both partners equal (Constitution I).
- Locking in from "Nhớ quán cũ" does not change the place's status.
- Days since last lock-in are counted per calendar day in the Vietnam time zone (UTC+7).
- Out of scope: a picker filter "only long-unpicked places", per-partner gaps, reminders or
  notifications, a timeline of past picks (planned as a separate feature), letting the couple
  change the 30-day threshold in the app, and weighting by ratings.
- The interface is in Vietnamese.
