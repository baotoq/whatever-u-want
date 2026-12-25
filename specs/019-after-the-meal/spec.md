# Feature Specification: Where to Go After the Meal

**Feature Branch**: `019-after-the-meal`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "Ăn xong đi đâu: đúng ngày đi ăn, thẻ hiện sẵn một quán cà phê đã lưu ở gần để ghé sau bữa. Cà phê cũng thôi bị bốc
làm bữa chính."

A date rarely ends with the bill. The couple saves cafés and dessert places next to restaurants, but the app treats them all as a meal: it may
offer a coffee shop for Saturday's dinner, and says nothing when they stand outside after eating and wonder where to go.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Know where to go next (Priority: P1)

They have finished their hotpot. A partner opens the app: under today's place is one café from their own list, 400 m away, with the way to it.

**Why this priority**: It is the feature. The next place is there without searching, typing or agreeing on a filter.

**Independent Test**: Lock in a restaurant for today that has a saved café close by. The card on the home screen names it with its distance, on
both phones, and opens the way to it.

**Acceptance Scenarios**:

1. **Given** a meal for today and a saved café close to it, **When** a partner opens the home screen, **Then** the card names the café with its
   distance and a link to Google Maps.
2. **Given** a restaurant whose position is not known, **When** it is today's meal, **Then** a café in the same area is named instead.
3. **Given** several cafés within a short walk, **When** they eat in the same neighbourhood in different weeks, **Then** another one is named.
4. **Given** no café close by, or a meal that is at a café itself, **When** the card shows, **Then** it looks as it did before.
5. **Given** the partners went to a backup place instead, **When** the card shows it, **Then** the café is one close to that place.

---

### User Story 2 - A café is no dinner (Priority: P1)

The place for the next date is somewhere to eat. Cafés and dessert places only come up when nothing else is left or when a partner asks for them.

**Why this priority**: A coffee shop as Saturday's dinner costs a tap on "Đổi", and the cafés are now needed for something else.

**Independent Test**: With restaurants and cafés on the list, look at many suggestions: no café. Filter the picker by "cà phê": only cafés.

**Acceptance Scenarios**:

1. **Given** places to eat and cafés, **When** the app chooses the place for a date or the picker draws one, **Then** it is a place to eat.
2. **Given** the picker is filtered by a tag, **When** it draws, **Then** every matching place can come up, cafés too.
3. **Given** only cafés are left, **When** a place is chosen, **Then** it is one of them.
4. **Given** today's meal is at a restaurant, **When** its backups show, **Then** none of them is a café; for a meal at a café they are cafés.

---

### Edge Cases

- A café that also serves food, like "Cà phê Cơm Nhà": it counts as a place to eat.
- A café that the words do not reveal: it is treated as a place to eat, as before. The tag "cà phê" corrects that.
- The place for the current date is a café from before this feature: it stays until somebody changes it.
- They want coffee instead of a meal: the picker with the tag, "Nhớ quán cũ" and the detail view lock in cafés as before.
- A position is only an estimate: the distance says "khoảng".
- No connection: the café still shows.

## Requirements *(mandatory)*

### Functional Requirements

**After the meal**

- **FR-001**: On the day of a meal, the home screen MUST name one saved café or dessert place close to that day's place, with its distance or the
  shared area and a link to Google Maps, without a tap and without asking for the phone's location.
- **FR-002**: Those within 1 km MUST take turns from week to week. Without one, it MUST be the closest within 3 km, and without that, those in the
  same area whose distance is not known MUST take turns.
- **FR-003**: It MUST NOT be blacklisted, removed, rated "Dở" by at least one partner, turned down for this date, or locked in for this or a later
  day.
- **FR-004**: Both partners MUST see the same one for the whole day, unless the meal, the list or a rating changes.
- **FR-005**: Nothing MUST show when no such place is close, or when the meal is at a café or dessert place itself.

**What counts as one**

- **FR-006**: A place MUST count as a café or dessert place when its name, dishes and tags name drinks or sweets, like cà phê, trà sữa, chè, kem or
  bánh ngọt, and nothing to eat a meal of.

**Suggestions**

- **FR-007**: The place for the date and the picker MUST be drawn from places to eat as long as one is left. With a tag filter in the picker, all
  matching places MUST be drawn as before.
- **FR-008**: The backups of feature 017 MUST be of the same sort as today's place.

**Access and offline**

- **FR-009**: It MUST be visible only for signed-in partners. Offline it MUST show what was loaded last.

### Key Entities

- **Stop after the meal**: a saved café or dessert place close to today's meal; worked out, not stored.
- **Kind of food**: as in feature 016, now also telling drinks and sweets from meals.

## Success Criteria *(mandatory)*

- **SC-001**: Seeing where to go next takes 0 taps, the way there one.
- **SC-002**: In 200 suggestions from a list with cafés and places to eat, none is a café.
- **SC-003**: With three cafés within 1 km, all three are named within three weeks.
- **SC-004**: The feature costs nothing per month.

## Assumptions

- One place is enough; "Gần đây" lists the others.
- Whether they really went there is not asked or recorded. A partner can mark it "Đã đi" on its page.
- Bars are not recognised as something for after the meal.
- The interface is in Vietnamese.
