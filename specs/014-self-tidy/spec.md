# Feature Specification: The App Tidies Up by Itself

**Feature Branch**: `014-self-tidy`

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "Làm gói 'app tự lo' hết luôn đi: tự điền tag và khu vực cho quán thiếu, quán hay bị Đổi thì tự ít ra, nhớ
full e2e"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Missing tags and area fill themselves (Priority: P1)

A place without tags or without an area gets them from what is already saved about it: its name, dishes, note, Maps link and
position. This happens on saving, and once for all places saved earlier. Nobody has to open or confirm anything.

**Why this priority**: Filters and the picker only work on places that have tags and an area, and lazy partners skip those fields.

**Independent Test**: Save "Lẩu Bò Cô Ba" with the note "12 Lê Lợi, Quận 1" and nothing else: it has the tag "lẩu" and the area
"Quận 1".

**Acceptance Scenarios**:

1. **Given** a new place with only a name and a note, **When** it is saved, **Then** the tags and the area they name are filled in.
2. **Given** a place saved before this feature, **When** a partner opens the app, **Then** it is filled in the same way.
3. **Given** a place without an area, **When** it gets an exact position, **Then** the area is the district of that position.
4. **Given** a place with tags or an area chosen by a partner, **When** the app tidies up, **Then** those stay as they are.
5. **Given** nothing or more than one district is named, **When** the app tidies up, **Then** the area stays empty.

---

### User Story 2 - What the app filled in can be seen and corrected (Priority: P2)

The detail view says what the app filled in. A partner corrects or empties it in the normal form, and the app leaves it alone from
then on.

**Why this priority**: Guesses are sometimes wrong, and a wrong one that comes back is worse than an empty field.

**Independent Test**: Remove the filled-in tag, save, reload: the tag stays away.

**Acceptance Scenarios**:

1. **Given** a filled-in tag, **When** the detail view opens, **Then** it says that the app filled in the tag.
2. **Given** a partner empties or changes the field, **When** the place is saved again later, **Then** the app does not fill it in
   again and the line is gone.

---

### User Story 3 - Places often turned down come up less (Priority: P1)

A place turned down with "Đổi" on 3 different days without being chosen since comes up about half as often; from 6 days on, about
a quarter as often. Choosing it once ends that. It is never left out completely.

**Why this priority**: It saves the same tap every few days, without asking for a rating.

**Independent Test**: Turn a place down on 3 days: its detail view says it comes up less, and choosing it ends that.

**Acceptance Scenarios**:

1. **Given** a place turned down on 3 days, **When** the app suggests places, **Then** it comes up about half as often as before.
2. **Given** a place passed over in the picker, **When** the partner chooses another place in that round, **Then** that counts as
   one day turned down; passes taken back with "Quay lại" and rounds without a choice do not count.
3. **Given** such a place, **When** it is chosen, **Then** counting starts again.
4. **Given** such a place, **When** a partner opens it, **Then** the app says why it comes up less and offers "Gợi ý lại như thường".

---

### Edge Cases

- Both partners turn the same place down on one day: one day.
- "Xem lại từ đầu" after everything was turned down: that day does not count, because it says nothing about single places.
- Turned down more than 60 days ago: no longer counts.
- "Không cay" gives no tag "cay"; words inside links are not read.
- "Bánh tráng nướng Đà Lạt" gives no area, because it names a dish. A district counts when it is written with "quận", "q.",
  "huyện" or stands alone between commas.
- A tag deleted in the tag list is not created again.
- No connection: nothing is filled in until the next request.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST fill in missing tags from the name, dishes and note with the rules of feature 008, using existing tags only.
- **FR-002**: The app MUST fill in a missing area from, in this order: an exact position, the address in the Maps link, exactly one
  district in the name, dishes and note.
- **FR-003**: The app MUST NOT change tags or an area that are not empty, and MUST NOT fill in a field a partner changed or emptied.
- **FR-004**: Tidying up MUST NOT contact outside services, use up lookups, or show as an update by a partner.
- **FR-005**: Places saved earlier MUST be tidied up without any action.
- **FR-006**: The detail view MUST say which fields the app filled in.
- **FR-007**: The app MUST keep, per place and day, that it was turned down and by whom.
- **FR-008**: Turned down on at least 3 days within 60 days since it was last chosen MUST halve a place's chance, at least 6 days
  MUST quarter it. This applies on top of the rules of features 002, 004 and 012, on the home screen and in the picker.
- **FR-009**: The detail view MUST say when a place comes up less for this reason and let either partner end it.

### Key Entities

- **Place**: also knows, for tags and for area, whether the app may fill it in, has done so, or must leave it alone.
- **Turn-down**: a place, a day and the partner; at most one per place and day.

## Success Criteria *(mandatory)*

- **SC-001**: Places whose text names a known dish or district have tags and an area without a tap.
- **SC-002**: A corrected field is never overwritten.
- **SC-003**: A place turned down on 3 days comes up 40–60% as often as an equal one.
- **SC-004**: The feature costs nothing per month.

## Assumptions

- Only what is already saved is read. A place with only a short link or a TikTok link and no text stays empty; "Lấy từ link" in the
  form still works for it.
- A tag created later applies to places saved or edited after that.
- Turn-downs from before this feature are not counted.
- The interface is in Vietnamese.
