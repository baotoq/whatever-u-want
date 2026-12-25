# Feature Specification: A Backup Place Near the Date

**Feature Branch**: `017-backup-place`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "Quán dự phòng: thẻ kèo hiện sẵn 1–2 quán đã lưu ở gần đó, phòng khi tới nơi đóng cửa hay hết chỗ."

The app does not know opening hours: Google gives them only through a paid service. With one date a week, a closed door costs the whole
evening. The couple already has other places on the list; the app only has to say which of them are around the corner.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See what else is close (Priority: P1)

It is Saturday evening and the place is closed. A partner opens the app: under today's place are two more from their own list, with how far
away they are. Nothing was typed or tapped for it.

**Why this priority**: It is the feature. Searching on an empty stomach in front of a closed door is where a date goes wrong.

**Independent Test**: Lock in a place for today that has saved places nearby. The card on the home screen names the two closest ones with
their distance, on both phones.

**Acceptance Scenarios**:

1. **Given** a meal for today and saved places around it, **When** a partner opens the home screen, **Then** up to two of them are listed
   under it, the nearest first, each with its distance.
2. **Given** a place whose position is not known, **When** it is today's meal, **Then** places in the same area are listed instead, marked
   as being in that area.
3. **Given** a place near it that one partner finds bad, that is blacklisted or that was turned down for this date, **When** the card shows,
   **Then** that place is not on it.
4. **Given** nothing saved is close, **When** the card shows, **Then** it looks as it did before.
5. **Given** a place locked in for a later day, **When** the card shows, **Then** there are no backups yet; "Đổi" is there for that.

---

### User Story 2 - Go there with one tap (Priority: P1)

The partner taps "Qua đây" next to one of them. It is now today's meal on both phones, with its Maps button, and the closed place stays on
the list as if nothing had happened.

**Why this priority**: Without it the app would take the closed place for eaten the next day.

**Independent Test**: Tap "Qua đây" on one phone: the other shows the new place. The next day only the new place is "Đã đi", and the closed one
comes up in suggestions as often as before.

**Acceptance Scenarios**:

1. **Given** the backups, **When** either partner taps "Qua đây", **Then** that place is today's meal for both, with who chose it, and no
   question is asked.
2. **Given** a tap by mistake, **When** the partner taps "Hoàn tác" in the message that follows, **Then** the earlier place is back.
3. **Given** the closed place was left, **When** the card shows the new one, **Then** the closed one is not offered as its backup.
4. **Given** the next day, **When** a partner opens the app, **Then** the line about the last meal names the new place, and the closed one is
   neither "Đã đi" nor counted as recently eaten.

---

### Edge Cases

- A position is only an estimate: the distance says "khoảng".
- Both tap at the same moment: the first tap counts, the second only refreshes the card.
- The backup was blacklisted or removed meanwhile: the app says so and shows the current ones.
- Something else is locked in for today through the picker: the backups are the ones around that place.
- Lunch and dinner on the same day: the backups belong to the day's last lock-in.
- No connection: the backups show, "Qua đây" is disabled.
- They ate and nobody needed a backup: the lines are gone the next day.

## Requirements *(mandatory)*

### Functional Requirements

**Backups**

- **FR-001**: On the day of a meal, the home screen MUST list up to two saved places close to that day's place, without a tap and without
  asking for the phone's location.
- **FR-002**: A place MUST NOT be listed when it is blacklisted, removed, rated "Dở" by at least one partner, turned down for this date,
  locked in for a later day, or was itself locked in earlier that day.
- **FR-003**: Places within 3 km in a straight line come first, the nearest on top. Free lines go to places in the same area whose distance is
  not known, those both partners like first, then the latest saved.
- **FR-004**: Each line MUST show the name, with a link to the place, and the distance or the shared area.

**Switching**

- **FR-005**: Either partner MUST be able to make a backup the meal of the day with one tap. It keeps lunch or dinner of the one it replaces.
- **FR-006**: The app MUST offer to take the switch back in the message that confirms it.
- **FR-007**: Today's meal MUST lead to Google Maps, through its link or, without one, a search for its name and area.
- **FR-008**: A lock-in that was replaced on the same day MUST NOT count as eaten: not for "Đã đi", the last meal, "recently eaten" or
  "Lâu rồi chưa ăn".
- **FR-009**: A tap on a card that is no longer current MUST NOT change anything but the card.

**Access and offline**

- **FR-010**: Backups MUST be visible and usable only for signed-in partners. Offline they MUST show what was loaded last, without the action.

### Key Entities

- **Backup**: a saved place close to today's meal, with its distance or the area they share; worked out, not stored.
- **Pick (lock-in)**: as in feature 002; the last one of a day is its meal.

## Success Criteria *(mandatory)*

- **SC-001**: From a closed door to the route to another place takes two taps: "Qua đây" and "Mở Google Maps".
- **SC-002**: In 10 checks with at least two suitable places within 3 km, two are listed, the closest first.
- **SC-003**: Seeing them takes 0 taps and 0 permissions.
- **SC-004**: The feature costs nothing per month.

## Assumptions

- The distance is from the place of the meal, not from the phone: at a closed door that is the same.
- A straight line is good enough to choose between places around the corner.
- "Đóng cửa" is not recorded. Whether a place is closed for good is for "Chê" or "Xoá".
- The interface is in Vietnamese.
