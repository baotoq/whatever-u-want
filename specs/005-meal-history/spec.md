# Feature Specification: Meal History

**Feature Branch**: `005-meal-history`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Lịch sử ăn uống: Timeline các quán đã chốt theo ngày, kèm thống kê
nhỏ như tháng này ăn mấy lần hay khu nào hay đi nhất. Dựa trên picks."

## Clarifications

### Session 2026-12-20

- Q: Who may delete a lock-in, and is it recorded? → A: Either partner may permanently delete any
  lock-in, not only their own, after confirming; no record of who deleted it is kept.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Where have we eaten lately? (Priority: P1)

A partner opens "Lịch sử ăn uống" and sees every place the couple locked in with "Chốt quán này",
newest first, grouped by day. Each entry shows the place's name, area, which partner locked it
in and at what time. Tapping an entry opens the place's detail view.

**Why this priority**: The lock-ins are already stored by the picker but nobody can see them.
With only this story the couple can answer "when did we last eat there?" and "what did we eat
last week?" without guessing.

**Independent Test**: Lock in 5 places over 3 different days, including two lock-ins on the same
day by different partners. Open the history on the other partner's phone and confirm all 5
entries appear under the right days, newest first, each with the right partner and time.

**Acceptance Scenarios**:

1. **Given** lock-ins on several days, **When** a partner opens "Lịch sử ăn uống", **Then** the
   entries are grouped by day in Vietnam time, the newest day first and the newest entry first
   within a day.
2. **Given** a lock-in, **When** it is shown in the history, **Then** it shows the place's name,
   area, the partner who locked it in and the time of day.
3. **Given** two lock-ins on the same day, **When** the day is shown, **Then** both entries are
   listed and the later one is marked as that day's pick ("Chốt cuối").
4. **Given** a lock-in made by partner A, **When** partner B opens the history, **Then** partner B
   sees the same entry with partner A as the one who locked it in.
5. **Given** an entry for a place that is not removed, **When** a partner taps it, **Then** the
   place's detail view opens.
6. **Given** no lock-ins yet, **When** a partner opens the history, **Then** the app says nothing
   has been locked in yet and offers to open "Hôm nay ăn gì?".

---

### User Story 2 - History stays truthful (Priority: P1)

Places change after a meal: one gets blacklisted after a bad dinner, another is removed or
renamed. The history still shows that the couple ate there, with a marker so nobody is confused
when the place is no longer on the list.

**Why this priority**: A history that silently drops entries when a place is blacklisted or
removed is wrong exactly when it matters ("we went there, that's why we blacklisted it").
Rejections are first-class data (Constitution I).

**Independent Test**: Lock in places A, B and C. Blacklist A, remove B, rename C. Confirm the
history still shows three entries: A with a "Đã chê" marker, B with a "Đã xóa" marker, and C with
its new name.

**Acceptance Scenarios**:

1. **Given** a lock-in for a place that was later blacklisted, **When** the history is shown,
   **Then** the entry is still listed with a "Đã chê" marker and can still be opened.
2. **Given** a lock-in for a place that was later removed, **When** the history is shown, **Then**
   the entry is still listed with its name and a "Đã xóa" marker.
3. **Given** a removed place that is still in "recently removed", **When** a partner taps its
   entry, **Then** the app offers to open it in "recently removed", where it can be restored.
4. **Given** a removed place past its 30-day restore window, **When** a partner taps its entry,
   **Then** nothing opens and the entry stays readable.
5. **Given** a place that was renamed or had its area changed, **When** the history is shown,
   **Then** its entries show the current name and area.

---

### User Story 3 - A small look back at the month (Priority: P2)

At the top of the history, a small summary covers one month, the current month by default:
how many times the couple locked in a place, how many different places, the places and areas they
went to most, the most common tags, and how many lock-ins each partner made. The partners can
step back to earlier months.

**Why this priority**: It is the fun part ("tháng này ăn phở 6 lần rồi đó") and it nudges the
couple to try new places. The timeline is useful without it.

**Independent Test**: In one month, lock in place A three times, place B twice and place C once,
with 4 lock-ins by partner A and 2 by partner B. Open the summary for that month and confirm it
shows 6 lock-ins, 3 places, A then B as the top places, and a 4–2 split between the partners.
Step back one month and confirm the numbers change to that month's.

**Acceptance Scenarios**:

1. **Given** lock-ins in the current month, **When** a partner opens the history, **Then** the
   summary shows the current month's number of lock-ins and number of distinct places.
2. **Given** lock-ins in a month, **When** the summary is shown, **Then** it lists up to 3 most
   locked-in places, up to 3 most visited areas and up to 3 most common tags, each with its count.
3. **Given** lock-ins by both partners in a month, **When** the summary is shown, **Then** it shows
   how many lock-ins each partner made, by display name, in a playful tone with no winner, loser
   or blame wording.
4. **Given** the summary for a month, **When** a partner taps the previous or next month,
   **Then** the summary shows that month's numbers; it cannot go past the current month or before
   the month of the first lock-in.
5. **Given** a month without lock-ins, **When** its summary is shown, **Then** the app says the
   couple did not lock in anything that month.

---

### User Story 4 - Fix a wrong lock-in (Priority: P3)

A partner tapped "Chốt quán này" by mistake, or the couple changed their mind and went somewhere
else. Either partner can delete that lock-in from the history after confirming, and it no longer
counts anywhere.

**Why this priority**: Without it, mistakes stay in the history and the stats forever. It matters
less than seeing the history, and mistakes should be rare.

**Independent Test**: Lock in place A and then place B on the same day. Delete the lock-in for B
from the history and confirm B's entry is gone, A is today's pick again in the picker, and the
month's count dropped by one, on both partners' phones.

**Acceptance Scenarios**:

1. **Given** any lock-in, **When** either partner taps "Xóa lần chốt này", **Then** the app asks
   for confirmation and says the deletion cannot be undone.
2. **Given** the partner confirms, **When** the deletion completes, **Then** the entry disappears
   from the history and the stats for both partners.
3. **Given** the deleted lock-in was today's pick, **When** a partner opens the picker, **Then**
   the previous lock-in of the same day becomes today's pick, or there is no today's pick if none
   is left.
4. **Given** a lock-in was deleted, **When** the picker runs, **Then** the deleted lock-in no
   longer lowers that place's chance, and the place's detail view shows the last remaining
   lock-in as "last picked".

---

### Edge Cases

- Several lock-ins on one day, for example lunch and dinner or a change of mind: all are listed
  and counted; the latest is marked as the day's pick, matching today's pick in feature 002.
- A lock-in made just before or after midnight Vietnam time: it is grouped by the Vietnam day,
  whatever time zone the phone is set to.
- The same place locked in twice on the same day: both entries are listed and both count.
- A place without an area: its lock-ins count in the totals but not in the top areas.
- Areas written with different case or diacritics ("Quận 1", "quan 1"): counted as one area, using
  the same matching as feature 001, and shown with the most recently used spelling.
- A tag renamed or deleted after the meal: the stats use the place's current tags.
- Ties in the top lists: places, areas or tags with the same count share a rank and are ordered
  alphabetically; the list still shows at most 3.
- A month in which only one partner locked in: the split still shows both partners, one with 0.
- Both partners delete the same lock-in at the same time: the second deletion reports that it is
  already gone and changes nothing else.
- A partner opens the history while the other partner locks in a place: the new entry appears on
  the next view of the history.
- A long history (hundreds of lock-ins): the timeline loads older entries in pages as the partner
  scrolls, and opening it stays fast.

## Requirements *(mandatory)*

### Functional Requirements

**Timeline**

- **FR-001**: The system MUST show every lock-in as an entry in a shared history, visible to both
  partners.
- **FR-002**: Entries MUST be grouped by day in Vietnam time (UTC+7), newest day first and newest
  entry first within a day. Day headers MUST say "Hôm nay" and "Hôm qua" for the two latest days
  and show the weekday and date otherwise.
- **FR-003**: Each entry MUST show the place's current name and area, the partner who locked it in
  and the time of the lock-in.
- **FR-004**: On a day with several lock-ins, the latest one MUST be marked as the day's pick;
  every lock-in of the day MUST still be listed.
- **FR-005**: The timeline MUST load the most recent 30 entries first and load older entries in
  pages of 30 as the partner scrolls, until the first lock-in is reached.
- **FR-006**: Tapping an entry MUST open the place's detail view, except for removed places
  (FR-008).

**Changed places**

- **FR-007**: Lock-ins for blacklisted places MUST stay in the history with a "Đã chê" marker.
- **FR-008**: Lock-ins for removed places MUST stay in the history with their name and a "Đã xóa"
  marker. While the place can still be restored, tapping the entry MUST lead to it in "recently
  removed"; after that the entry MUST NOT open anything.
- **FR-009**: Blacklisting, removing or editing a place MUST NOT delete or change its lock-ins.

**Monthly summary**

- **FR-010**: The history MUST show a summary for one calendar month in Vietnam time, the current
  month by default, with previous and next month controls bounded by the month of the first
  lock-in and the current month.
- **FR-011**: The summary MUST show the number of lock-ins and the number of distinct places in
  the month.
- **FR-012**: The summary MUST show up to 3 most locked-in places, up to 3 most visited areas and
  up to 3 most common tags in the month, each with its count. Areas MUST be grouped with the same
  case- and diacritic-insensitive matching as the places list; lock-ins of places without an area
  MUST be left out of the top areas.
- **FR-013**: The summary MUST show how many lock-ins each partner made in the month, by display
  name, with playful wording and without ranking, winner or blame labels.
- **FR-014**: Lock-ins for blacklisted and removed places MUST count in the summary like any
  other lock-in.

**Deleting a lock-in**

- **FR-015**: Either partner MUST be able to delete any lock-in from the history, after confirming
  a prompt that says the deletion cannot be undone.
- **FR-016**: A deleted lock-in MUST disappear from the history, the summary, today's pick, the
  place's "last picked" info and the picker's recent-pick weighting.

**Access and usability**

- **FR-017**: The history MUST be available only to signed-in partners.
- **FR-018**: The history MUST be reachable in one tap from the places list and from the picker,
  and be usable one-handed on a phone.

### Key Entities

- **Pick**: a lock-in as defined in feature 002: which place, which partner, and when. This
  feature reads picks and lets a partner delete one; it adds no new data.
- **History day**: a Vietnam calendar day with one or more picks; its latest pick is the day's
  pick. Derived, not stored.
- **Monthly summary**: counts derived from the picks of one Vietnam calendar month and the
  current state of their places (area, tags): totals, top places, top areas, top tags and
  per-partner counts. Derived, not stored.
- **Place**: as defined in feature 001; the history reads its current name, area, tags, status
  and removal state.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From the places list, a partner sees the latest lock-ins in under 2 seconds and at
  most 1 tap, also with 1,000 lock-ins stored.
- **SC-002**: Every lock-in appears in the history exactly once, under the right Vietnam day,
  including lock-ins for blacklisted and removed places: 0 missing and 0 duplicated entries in a
  check of 100 lock-ins.
- **SC-003**: For any month, the summary's totals, top places, top areas, top tags and
  per-partner counts match a manual count of that month's lock-ins in 100% of checks.
- **SC-004**: A wrong lock-in can be deleted in at most 3 taps from opening the history, and the
  change shows on the other partner's phone on their next view.
- **SC-005**: In the first month after release, each partner opens the history at least twice.
- **SC-006**: Running the feature costs nothing per month.

## Assumptions

- A lock-in stands for a meal the couple had. The app does not ask whether they actually went;
  a lock-in that did not happen is deleted by hand (User Story 4).
- Every lock-in counts in the stats, including several on the same day, because lunch and dinner
  are both meals. The day's latest lock-in is only marked, not counted differently.
- Either partner can delete any lock-in, not only their own, after a confirmation; this keeps
  both partners' weight equal. Deletion is permanent, with no "recently deleted" view and no
  record of who deleted it.
- Entries and stats use the place's current name, area and tags, not the values at the time of
  the lock-in.
- Days and months follow the Vietnam time zone (UTC+7), as in feature 002.
- Pages of 30 entries and top lists of 3 are starting values and can be tuned later without
  changing the feature's shape.
- Skips are kept on the device only (feature 002), so the history and the stats cover lock-ins
  only, not skips.
- Out of scope: ratings and reviews of a meal, notes or photos on an entry, adding a past meal
  that was never locked in, editing a lock-in's place or time, searching or filtering the
  timeline, charts, yearly summaries, exporting the history, and suggestions such as "lâu rồi
  chưa ăn", which belong to separate features.
- The interface is in Vietnamese.
