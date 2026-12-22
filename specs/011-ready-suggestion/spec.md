# Feature Specification: A Place Ready When the App Opens

**Feature Branch**: `011-ready-suggestion`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Feature cho người lười, ít tương tác với app. Mở app là có quán: trang chủ hiện sẵn một quán
cho hôm nay, bấm một cái là chốt, không cần vào picker. Tự đánh dấu 'Đã đi': chốt quán xong, qua hôm sau app tự chuyển sang
'Đã đi', không đi thì bấm bỏ."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open the app, see a place, lock it in (Priority: P1)

A partner opens the app. At the top of the home screen there is already one place for today, with a big "Chốt". One tap and
the decision is made for both. No picker, no filters, no list.

**Why this priority**: It is the whole point: from opening the app to a decision in one tap.

**Independent Test**: With a few saved places and nothing locked in today, open the app, tap "Chốt" once, and see the same
place as today's pick on the other partner's phone.

**Acceptance Scenarios**:

1. **Given** eligible places and no lock-in today, **When** a partner opens the home screen, **Then** one place shows with
   its name, area, dishes and price, without any tap.
2. **Given** the suggestion, **When** a partner taps "Chốt", **Then** it is locked in as from the picker, and the card
   changes to "Hôm nay ăn {tên quán}" with who locked it in and a link to its Maps place.
3. **Given** a suggestion for today, **When** the other partner opens the app, **Then** they see the same place.
4. **Given** a place is locked in today, **When** either partner opens the app, **Then** the card shows today's pick and a
   small "Chọn bữa khác" that opens the picker.
5. **Given** no eligible place, **When** the home screen opens, **Then** no card shows and the rest works as before.

---

### User Story 2 - Not that one (Priority: P1)

A partner does not feel like the suggested place and taps "Đổi". Another one appears, for both.

**Why this priority**: Without it one partner is stuck with what the app says, and neither may only propose or only accept
(constitution I).

**Independent Test**: Tap "Đổi" on one phone; the other phone shows the new place and who changed the last one. Go on until
none is left.

**Acceptance Scenarios**:

1. **Given** the suggestion, **When** either partner taps "Đổi", **Then** a place not yet turned down today appears for
   both, with a line such as "Em đổi Phở Thìn".
2. **Given** both partners tap "Đổi" on the same place at about the same time, **When** both taps arrive, **Then** it is
   changed once, not twice.
3. **Given** every eligible place was turned down today, **When** a partner taps "Đổi", **Then** the app says so and offers
   to start over.
4. **Given** the suggested place is blacklisted or removed, **When** a partner opens the app, **Then** another one shows.

---

### User Story 3 - "Đã đi" marks itself (Priority: P2)

The couple locks in a place they wanted to try and goes there. The next day the place is "Đã đi" without anybody touching the
app. If they did not go after all, one tap on "Hôm qua không đi" takes it back.

**Why this priority**: It removes a chore that is easily forgotten, and "Nhớ quán cũ" and the picker's chances depend on it.
The suggestion is useful without it.

**Independent Test**: Lock in a "Muốn thử" place, move to the next day, open the app: it is "Đã đi". Tap "Hôm qua không đi":
it is "Muốn thử" again and the lock-in is gone from the history.

**Acceptance Scenarios**:

1. **Given** a "Muốn thử" place that was the day's final lock-in, **When** the next day begins in Vietnam, **Then** it
   counts as "Đã đi" everywhere.
2. **Given** several lock-ins on one day, **When** the next day begins, **Then** only the final one ("Chốt cuối") is marked.
3. **Given** yesterday's final lock-in, **When** a partner opens the app, **Then** a small line says "Hôm qua ăn {tên quán}"
   with "Không đi"; ignoring it is fine and it is gone the day after.
4. **Given** that line, **When** either partner taps "Không đi", **Then** the lock-in is deleted, a status the app changed
   goes back to "Muốn thử", and the app offers to undo for a few seconds.
5. **Given** a partner sets the place back to "Muốn thử" by hand, **When** the app is opened later, **Then** the same
   lock-in does not change it again.

---

### Edge Cases

- The app stays open past midnight: on returning to it, the card is for the new day.
- The suggested place is edited or gets another area: the card shows the current data.
- A place is added during the day: it can appear after "Đổi"; the current suggestion stays.
- "Chốt" on both phones at the same time: one lock-in, not two.
- A lock-in made from the picker, "Nhớ quán cũ" or the nearby list: the card shows it as today's pick.
- Today's lock-in is deleted in the history: the card returns to the last suggestion.
- No connection: the card shows today's pick or suggestion if it was loaded today, with its buttons disabled; otherwise no
  card.
- The place locked in yesterday was blacklisted before the day ended: it stays blacklisted.
- Yesterday's lock-in has a photo: "Không đi" says that the photo is deleted too and asks first.
- The app is not opened for a week: every day's final lock-in is marked; only yesterday's shows the line.

## Requirements *(mandatory)*

### Functional Requirements

**Suggestion**

- **FR-001**: The home screen MUST show one suggested place for the current day in Vietnam, without any tap, when nothing is
  locked in today and a place is eligible.
- **FR-002**: Eligible places and their chances MUST be those of the picker without filters (features 002 and 004).
- **FR-003**: Both partners MUST see the same suggestion, and it MUST stay the same until it is changed, locked in, or no
  longer eligible, or the day ends.
- **FR-004**: One tap on "Chốt" MUST lock the suggestion in, with the same rules as in the picker. A repeated or
  simultaneous tap MUST NOT create a second lock-in.
- **FR-005**: Either partner MUST be able to change the suggestion with one tap. A place turned down today MUST NOT be
  suggested again today, unless they start over.
- **FR-006**: The app MUST show who turned down the last place. Turning down MUST NOT change the place's status or its
  chances on other days.
- **FR-007**: After a lock-in, the card MUST show today's pick with a way to the picker.
- **FR-008**: The card MUST NOT delay the list or move it after it has appeared.
- **FR-009**: The picker MUST keep working as before, with its own rounds and filters.

**"Đã đi" by itself**

- **FR-010**: From the next Vietnam day on, the final lock-in of a day MUST make a "Muốn thử" place "Đã đi", without anyone
  opening the app or doing anything.
- **FR-011**: One lock-in MUST change a status at most once. A status set by a partner afterwards MUST stay.
- **FR-012**: The change MUST be recorded as made by the app because of that lock-in, not as a partner's edit.
- **FR-013**: On the day after a lock-in, the home screen MUST offer "Không đi" for the final one. It MUST delete the
  lock-in and reverse a status change the app made because of it. It MUST be possible to undo right afterwards.
- **FR-014**: Lock-ins made before this feature MUST NOT change any status.

**Access and offline**

- **FR-015**: All of this MUST be available only to signed-in partners.
- **FR-016**: Offline, the card MUST show what was loaded for the current day and its buttons MUST be disabled.

### Key Entities

- **Daily suggestion**: for one Vietnam day, the suggested place and the places turned down, with who did it. Shared by both;
  of no use after the day.
- **Pick (lock-in)**: as in feature 002, plus whether it has already marked its place "Đã đi".
- **Place status**: as in feature 001; can now also be changed by the app.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From opening the app to a decision takes one tap and under 5 seconds.
- **SC-002**: The suggestion is visible within 1 second after the home screen on a normal mobile connection.
- **SC-003**: In 20 checks on two phones, both show the same suggestion every time after opening the app.
- **SC-004**: Keeping "Đã đi" right for a meal that took place takes 0 taps.
- **SC-005**: Over two weeks of use, at least half of the lock-ins come from the home screen instead of the picker.
- **SC-006**: The feature costs nothing per month.

## Assumptions

- One suggestion per day, not per meal. For a second meal the partners use the picker.
- The suggestion takes no filters. Whoever wants spicy food today uses the picker.
- The suggestion is the same for both, so that "the app says X" means the same on both phones.
- A lock-in means the couple went, unless they say otherwise the next day.
- Nothing is sent to the phones; the card is there when the app is opened. Notifications at meal times are a separate feature,
  because they need scheduled work, which constitution principle II does not allow yet.
- The interface is in Vietnamese.
