# Feature Specification: "Hôm nay ăn gì?" Picker

**Feature Branch**: `002-meal-picker`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Chọn giùm: bấm một nút, app random một quán còn đang hoạt động,
không lấy quán đã chê, có thể lọc theo khu/tag/giá, có nút quay lại nếu chưa ưng."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Let the app pick for us (Priority: P1)

It is meal time and neither partner wants to decide. One of them opens the app, taps
"Hôm nay ăn gì?" and the app shows one place from the shared list, chosen at random. The
suggestion shows the place's name, dishes, area, price level and tags, and offers to open it in
Google Maps.

**Why this priority**: This is the problem the app is named after. With only this story the
couple can already stop arguing about where to eat.

**Independent Test**: With a list of 10 places, 2 of them blacklisted and 1 removed, tap the
picker 50 times and confirm every suggestion is one of the 7 eligible places and that more than
one distinct place comes up.

**Acceptance Scenarios**:

1. **Given** a list with eligible places, **When** a partner taps "Hôm nay ăn gì?", **Then** one
   eligible place is shown within 1 second.
2. **Given** blacklisted and removed places exist, **When** the picker runs any number of times,
   **Then** it never suggests a blacklisted or removed place.
3. **Given** a suggested place with a Maps link, **When** the partner taps the link, **Then** the
   location opens in Google Maps.
4. **Given** a suggested place, **When** the partner taps its name, **Then** the place's detail view
   opens.
5. **Given** no eligible place exists, **When** a partner opens the picker, **Then** the app says
   there is nothing to pick from and offers to add a place.

---

### User Story 2 - Not this one, pick again (Priority: P1)

The suggestion does not appeal to one of them. Either partner taps "Đổi quán khác" and the app
picks again, without showing the places already skipped in this round. Each skip records which
partner made it, so both partners' "no" counts the same.

**Why this priority**: A random pick with no way to say "no" is not usable; the couple would just
close the app and argue again. Equal veto power is what makes the pick fair for both (Constitution
I).

**Independent Test**: With 5 eligible places, skip 4 times in a row and confirm 5 different
places were shown, then confirm the app says every place has been skipped and offers to start
over.

**Acceptance Scenarios**:

1. **Given** a suggested place, **When** a partner taps "Đổi quán khác", **Then** a different
   eligible place is shown, and no place skipped in this round comes up again.
2. **Given** every eligible place has been skipped in this round, **When** a partner skips again,
   **Then** the app says the list is exhausted and offers to start a new round, which allows every
   eligible place again.
3. **Given** a partner skips a place, **When** the round is viewed, **Then** each skipped place
   shows which partner skipped it.
4. **Given** a round with skips, **When** the partner taps "Quay lại", **Then** the previously
   shown place is shown again and its skip is undone.

---

### User Story 3 - Narrow down before picking (Priority: P2)

Before picking, the partners can narrow the pool: only an area, only some tags, only some price
levels, or only places they have not tried yet. The pick uses only places that match. The
filters chosen last time are remembered on that device.

**Why this priority**: "Anywhere" is rarely true; usually it is "something near home and cheap".
The pick is only useful when it respects that, but the plain pick already helps without it.

**Independent Test**: With places in two areas, set the area to one of them and pick 30 times;
every suggestion is in that area. Clear the filters and both areas appear again.

**Acceptance Scenarios**:

1. **Given** filters on area, tags, price level or status, **When** the picker runs, **Then** every
   suggestion matches all filters, using the same matching rules as the places list (case and
   diacritic insensitive area, all selected tags must match).
2. **Given** filters that match no eligible place, **When** the picker runs, **Then** the app says no
   place matches and offers to clear the filters.
3. **Given** filters were set on the picker, **When** the partner opens the picker again later on
   the same device, **Then** the same filters are pre-selected.
4. **Given** a round with skips, **When** a partner changes the filters, **Then** a new round starts.

---

### User Story 4 - Lock it in (Priority: P2)

When both agree, a partner taps "Chốt quán này". The choice is saved with who locked it in and
when. Places locked in recently are picked less often, so the same place does not come up every
day. After eating there, the partner can mark it "been there" in one tap from the picker.

**Why this priority**: It closes the loop from "where do we eat?" to "we went there", and keeps
the picker from suggesting yesterday's place again. The pick works without it.

**Independent Test**: Lock in place A, then run the picker 50 times with A and 4 other eligible
places; A comes up noticeably less often than the others. Mark A "been there" from the picker and
confirm its status changed for both partners.

**Acceptance Scenarios**:

1. **Given** a suggested place, **When** a partner taps "Chốt quán này", **Then** the choice is saved
   with the partner and time, and both partners see it as today's pick.
2. **Given** a place locked in within the last 7 days, **When** the picker runs, **Then** that place is
   suggested less often than places not locked in recently, but can still come up.
3. **Given** today's pick has status "want to try", **When** a partner taps "Đã ăn rồi", **Then** the
   place's status becomes "been there".
4. **Given** a place was locked in, **When** a partner opens the place's detail view, **Then** it shows
   when it was last picked and by whom.

---

### Edge Cases

- Only one eligible place exists: it is shown; "Đổi quán khác" says there is no other place to
  pick and offers to clear the filters.
- A place is blacklisted, removed or edited by the other partner while it is the current
  suggestion: the next action on it (lock in, open details) uses its current state, and a
  blacklisted or removed place cannot be locked in.
- Both partners lock in different places on the same day: the later one becomes today's pick;
  both are kept in the pick history.
- A partner reloads the app in the middle of a round: the round (current place, skips) is kept on
  that device for the rest of the day.
- Every eligible place was locked in within the last 7 days: the picker still suggests places
  rather than reporting an empty list.
- A place is blacklisted directly from the picker: it is treated as a skip, the next place is
  shown, and the blacklist follows the same rules as on the place's detail view.

## Requirements *(mandatory)*

### Functional Requirements

**Picking**

- **FR-001**: The picker MUST suggest exactly one place at a time, chosen at random from the
  eligible pool.
- **FR-002**: The eligible pool MUST contain only places that are not blacklisted and not removed,
  and that match every active picker filter.
- **FR-003**: Both "want to try" and "been there" places MUST be eligible by default; the partner
  can restrict the pool to one status with a filter.
- **FR-004**: Places locked in within the last 7 days MUST have a lower chance of being suggested
  than other eligible places, and MUST still be eligible.
- **FR-005**: The suggestion MUST show the place's name, dishes, area, price level, tags and, if
  present, its Maps link.

**Rounds and skipping**

- **FR-006**: A round MUST start when the picker opens without an ongoing round, when the filters
  change, or when a partner starts a new round.
- **FR-007**: Within a round, a skipped place MUST NOT be suggested again.
- **FR-008**: Each skip MUST record which partner made it. Both partners' skips MUST have the same
  effect.
- **FR-009**: The partner MUST be able to undo the last skip and see the previous place again.
- **FR-010**: When every eligible place in a round has been skipped, the picker MUST say so and
  offer to start a new round.
- **FR-011**: A partner MUST be able to blacklist the current suggestion from the picker, with the
  same reason field and rules as the place's detail view.

**Filters**

- **FR-012**: The picker MUST offer the same filters as the places list: status, tags (all
  selected must match), area and price level, with the same matching rules.
- **FR-013**: The picker filters MUST be remembered on the device between visits.

**Locking in**

- **FR-014**: A partner MUST be able to lock in the current suggestion. The system MUST store the
  place, the partner and the time.
- **FR-015**: The most recent lock-in of the current day MUST be shown to both partners as today's
  pick when they open the picker.
- **FR-016**: From today's pick, a partner MUST be able to mark the place "been there" if its
  status is "want to try".
- **FR-017**: A place's detail view MUST show when it was last locked in and by whom.
- **FR-018**: A blacklisted or removed place MUST NOT be lockable.

**Access and usability**

- **FR-019**: The picker MUST be available only to signed-in partners.
- **FR-020**: The picker MUST be reachable in one tap from the places list and be usable
  one-handed on a phone.

### Key Entities

- **Pick round**: one session of picking on a device: the active filters, the current
  suggestion, and the places skipped so far with the partner who skipped each. Kept on the device
  for the day; not shared between partners.
- **Pick**: a lock-in: which place, which partner, and when. Shared by both partners; feeds
  today's pick, the "last picked" info on a place, and the lower chance for recent picks.
- **Place**: as defined in feature 001; the picker reads its fields, status, tags and blacklist
  state.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From opening the app to seeing a suggestion takes under 3 seconds and at most 2 taps.
- **SC-002**: Out of 1,000 picks, 0 suggestions are blacklisted or removed places, and 0 break an
  active filter.
- **SC-003**: With 10 eligible places and no recent lock-ins, each place is suggested between 5%
  and 15% of the time over 1,000 picks.
- **SC-004**: A place locked in within the last 7 days is suggested at most half as often as a
  place that was not.
- **SC-005**: In the first month, the couple locks in a place with the picker at least 8 times.
- **SC-006**: Running the feature costs nothing per month.

## Assumptions

- The partners usually pick together on one phone. A shared round where each partner votes on
  their own phone (swipe mode) belongs to phase 2 of the constitution and is out of scope here.
- Equal weight between partners in this feature means equal veto power: either partner can skip
  or blacklist a suggestion, and every skip records who made it.
- "Recently" means the last 7 days, and a recently picked place is half as likely to come up.
  These numbers can be tuned later without changing the feature's shape.
- "Today" follows the Vietnam time zone (UTC+7).
- Skips are not stored as rejections of the place; only blacklisting is a lasting rejection. Skip
  history is kept on the device for the round only.
- Locking in a place does not change its status; marking it "been there" is a separate tap.
- Per-partner ratings and taste profiles are out of scope; they belong to later features and may
  later influence the chance of a place being suggested.
- The interface is in Vietnamese.
