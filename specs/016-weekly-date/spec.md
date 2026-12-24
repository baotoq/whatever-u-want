# Feature Specification: The Place for This Week's Date

**Feature Branch**: `016-weekly-date`

**Created**: 2026-12-24

**Status**: Draft

**Input**: User description: "Thường thì 1 tuần hẹn hò có 1 lần. Kèo tuần này: app chọn sẵn một quán cho cả tuần và giữ nguyên đến buổi
hẹn, không ưng thì bấm Đổi; né loại món của 2-3 lần hẹn gần nhất; tự đoán hai đứa hay đi thứ mấy, trưa hay tối, rồi gợi ý món hợp buổi
đó; bấm một lần để thêm lịch hẹn lặp lại hằng tuần vào lịch điện thoại. Xem lại các mốc thời gian đang có vì mỗi tuần chỉ đi một lần."

The app was built around one meal a day. The couple goes out about once a week, so this feature changes the day on the home screen into
the next date, and the time limits of earlier features with it.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - One place until the date (Priority: P1)

Whenever a partner opens the app during the week, the home screen shows the same place for the next date, on both phones, with the day
they usually go. Either of them can change it.

**Why this priority**: A new place every day is noise for a couple that goes out once a week, and they cannot look forward to one.

**Independent Test**: Open the app on one phone and, days later, on the other: same place. Tap "Đổi" on the second: the first shows the
new one and who changed it.

**Acceptance Scenarios**:

1. **Given** saved places, **When** either partner opens the app on any day before the date, **Then** both see the same place.
2. **Given** that place, **When** a partner taps "Đổi", **Then** another one shows for both, with who turned down the last one, and the
   old one does not come back for this date.
3. **Given** a date took place, **When** a partner opens the app the next day, **Then** a place for the next date is ready.
4. **Given** the usual day passed without a date, **When** a partner opens the app, **Then** the same place is offered for today until
   Sunday; from Monday on there is a new one.

---

### User Story 2 - Lock it in ahead (Priority: P1)

A partner taps "Chốt" on Wednesday and means Saturday. The app remembers it for Saturday, shows it to both until then, and treats it as
eaten afterwards without another tap. The first time it asks for the day; from then on it knows.

**Why this priority**: "Chốt" meant "today". Locking in ahead would put a meal on the wrong day and mark the place "Đã đi" too early.

**Independent Test**: Lock in a place for a later day; it shows on both phones. On that day it is today's meal, the day after it is
"Đã đi" and in the history on the right day.

**Acceptance Scenarios**:

1. **Given** no meals yet, **When** a partner taps "Chốt", **Then** the app asks for the day once and locks the place in for it.
2. **Given** past dates mostly on Saturdays in the evening, **When** the next place is chosen, **Then** its day is the coming Saturday
   evening, and "Chốt" takes one tap.
3. **Given** a place locked in for Saturday, **When** either partner opens the app before, **Then** it shows the place, the day, who
   locked it in and its Maps link.
4. **Given** a place locked in for Saturday, **When** Saturday comes, **Then** it is today's meal; from Sunday on it is in the history
   under Saturday and the place is "Đã đi", even if nobody opened the app on Saturday.
5. **Given** a planned day, **When** a partner chooses another of the next 7 days, or lunch instead of dinner, **Then** it changes for
   both, whether locked in or not.
6. **Given** a place locked in for later, **When** either partner taps "Đổi" or "Bỏ chốt", **Then** it is open again: with another
   place, or with the same one.

---

### User Story 3 - Suggestions that suit a weekly date (Priority: P1)

After hotpot last week, hotpot is less likely this week. For an evening the app prefers what one eats in the evening. "Recently" and
"long ago" are counted in dates, not in daily meals.

**Why this priority**: The same kind of food two weeks in a row is the most likely reason to tap "Đổi".

**Independent Test**: Eat hotpot; among equal places, a hotpot place then comes up about a quarter as often as a grill place.

**Acceptance Scenarios**:

1. **Given** the last date was hotpot, **When** the app suggests places, **Then** places for hotpot come up about a quarter as often.
2. **Given** the date before that was sushi, **When** the app suggests places, **Then** Japanese places come up about half as often.
3. **Given** an evening date, **When** the app suggests places, **Then** hotpot, grill and seafood come up more often than phở, bún and
   cơm; for lunch it is the other way round.
4. **Given** a place eaten at 3 weeks ago, **When** the app suggests places, **Then** it still counts as recent.
5. **Given** a place turned down for two dates, **When** a partner opens it, **Then** the app says that it comes up less.

---

### User Story 4 - The last date stays for a week (Priority: P2)

The line about the last meal, with "Không đi" and the three faces, no longer disappears after one day.

**Why this priority**: Somebody who goes out once a week does not open the app exactly on the next day.

**Independent Test**: Open the app three days after a date: the line names the day and both can still rate; once both have since that day,
it is gone.

**Acceptance Scenarios**:

1. **Given** a date 3 days ago that a partner has not rated, **When** the app opens, **Then** the line "Thứ Bảy ăn {quán}" is there with
   the faces and "Không đi".
2. **Given** both have rated the place since the date, **When** the app opens from the second day after it on, **Then** the line is gone.
3. **Given** a date more than 7 days ago or a newer one, **When** the app opens, **Then** its line is gone.

---

### User Story 5 - Choose a particular place for the date (Priority: P2)

A partner who wants something in particular finds it in the picker or in "Nhớ quán cũ" and locks it in for the date instead of for today.

**Why this priority**: Without it, those screens would put the meal on the wrong day.

**Independent Test**: With a date planned for Saturday, lock in a place in the picker for it: the home screen shows it for Saturday and
nothing is planned for today.

**Acceptance Scenarios**:

1. **Given** the date is on a later day, **When** a partner looks at a place in the picker or in "Nhớ quán cũ", **Then** the main button
   locks it in for that day and a second one for today.
2. **Given** the date is today or its day is not known, **When** a partner looks at a place there, **Then** there is one button, for today.
3. **Given** a place was locked in for the date, **When** a partner locks in another one for it, **Then** the new one replaces it.

---

### User Story 6 - A weekly reminder in the phone's calendar (Priority: P2)

One tap adds a repeating event to the phone's calendar, on the day and at the time of the date, with a link to the app.

**Why this priority**: It replaces a notification, which would need scheduled work that the constitution does not allow yet.

**Independent Test**: Open the day sheet, tap the calendar link and confirm: the calendar shows the event every week.

**Acceptance Scenarios**:

1. **Given** a known day, **When** a partner opens the day sheet on an iPhone, iPad or Mac, **Then** it offers Apple Calendar and Google
   Calendar; elsewhere only Google Calendar.
2. **Given** the link, **When** it is opened, **Then** the calendar offers a weekly event on that weekday at 11:30 for lunch or 18:30 for
   dinner, with a link to the app.

---

### Edge Cases

- Both tap "Chốt" at the same time: one lock-in. One taps "Đổi" while the other taps "Chốt": the later tap counts, and both see it.
- A tap on a place that is no longer the current one, because the other partner changed it meanwhile, does nothing but refresh the card.
- The place locked in for later is blacklisted or removed before the day: the lock-in is void and another place shows.
- On the day itself another place is locked in through the picker: as before, the day's last lock-in is the meal.
- A meal on a day before the date: it is today's meal on that day, and the place for the date stays. If it was at that very place, a new date
  begins the day after.
- Every place was turned down: "Xem lại từ đầu", as before; it forgets the turn-downs for this date.
- No connection: the card shows the place for the date until its day is over, also when it was loaded on an earlier day.
- "Rẻ", "cay", "hẹn hò" and "việt" are not kinds of food to vary, nor are tags of the couple's own that name no food.
- The date moves to another weekday for good: the most frequent day of the last 8 weeks counts, and of equal ones the latest.

## Requirements *(mandatory)*

### Functional Requirements

**The next date**

- **FR-001**: The home screen MUST show one place for the next date, the same for both partners, until the date has taken place. Without a
  date it MUST stay until the Sunday after the planned day, or the first Sunday when no day is known.
- **FR-002**: Either partner MUST be able to change the place with one tap, also after it was locked in. A place turned down for a date
  MUST NOT be suggested for it again, unless they start over.
- **FR-003**: When a place is chosen for a new date, the app MUST set its day to the weekday, and its meal to the lunch or dinner, that
  was most frequent among the meals of the last 8 weeks, and of equal ones the latest. Without meals the day MUST stay open and the meal
  is dinner.
- **FR-004**: Either partner MUST be able to choose any of the next 7 days and lunch or dinner for the date.

**Locking in**

- **FR-005**: "Chốt" on the home screen MUST lock the place in for the day of the date, with one tap. If no day is known, the app MUST ask
  for it.
- **FR-006**: A place locked in for a later day MUST NOT count as today's meal, change the place's status or appear in the history before
  that day.
- **FR-007**: From that day on it MUST be the meal of that day, without anyone opening the app or doing anything, and follow the rules of
  features 005, 011 and 012 from there.
- **FR-008**: The app MUST show who locked it in and when, on the home screen and in the history.
- **FR-009**: Either partner MUST be able to undo a lock-in for a later day.
- **FR-010**: The picker and "Nhớ quán cũ" MUST offer to lock in for the date when it is on a later day, next to locking in for today.

**Suggestions**

- **FR-011**: A place that shares a kind of food with the last meal MUST come up a quarter as often, with one of the two before it half as
  often. Meals older than 8 weeks MUST NOT count.
- **FR-012**: A place whose food suits the meal of the date MUST come up 1.5 times as often, one that suits only the other meal 1.5 times
  less often. Unknown or mixed food changes nothing.
- **FR-013**: These MUST apply on top of the earlier rules, on the home screen and in the picker, and no place may drop out because of them.
- **FR-014**: The time limits MUST change as follows:

| Rule | Before | Now |
|---|---|---|
| Recently eaten, half as often (002) | 7 days | 28 days |
| "Lâu rồi chưa ăn", twice as often and in "Nhớ quán cũ" (004) | more than 30 days | more than 60 days |
| Often turned down, half as often (014) | 3 days within 60 | 2 days within 180 |
| Very often turned down, a quarter as often (014) | 6 days within 60 | 4 days within 180 |
| Line about the last meal (011, 012) | 1 day | 7 days, from the second on only until both have rated since |

**Reminder**

- **FR-015**: The app MUST offer a weekly event for the weekday and meal of the date for Apple and Google calendars. It MUST NOT contain
  places or names, and the app itself MUST NOT send anything.

**Access and offline**

- **FR-016**: Everything that shows or changes the couple's data MUST need a signed-in partner.
- **FR-017**: Offline, the card MUST show what was loaded for the date until its day is over, with its buttons disabled.

### Key Entities

- **Next date**: the one date ahead: place, day (may be open), lunch or dinner, places turned down for it, who locked it in and when.
- **Pick (lock-in)**: as before; one that was locked in ahead also knows when, and for which meal.
- **Kind of food**: worked out from a place's name, dishes and tags; not stored.

## Success Criteria *(mandatory)*

- **SC-001**: With a known day, a decision takes one tap on any day of the week; the first time two.
- **SC-002**: In 20 checks on two phones on different days before a date, both show the same place.
- **SC-003**: A meal locked in ahead is in the history on the right day with 0 further taps.
- **SC-004**: After a hotpot date, a hotpot place comes up 20–32% as often as an equal place without a shared kind.
- **SC-005**: The feature costs nothing per month.

## Assumptions

- One date a week. More meals still work, with "Ăn hôm nay" in the picker.
- A week runs from Monday to Sunday, in Vietnam time.
- The app takes a locked-in date for eaten, unless they say "Không đi", as in feature 011.
- An event in the phone's calendar does not follow later changes of the day; the partner deletes the old one and adds a new one.
- On an iPhone, the link in the event may open the browser instead of the app on the home screen.
- Lunch or dinner of earlier lock-ins is taken from their time: from 10:00 to 13:59 lunch, otherwise dinner.
- The interface is in Vietnamese.
