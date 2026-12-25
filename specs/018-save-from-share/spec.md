# Feature Specification: Save a Place from the Share Button

**Feature Branch**: `018-save-from-share`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "Lưu quán từ nút Chia sẻ: đang xem TikTok hay Google Maps, bấm Chia sẻ rồi Lưu quán là xong, khỏi copy link rồi
mở app."

Saving a place takes five steps today: share, copy the link, open the app, "Dán link", allow the paste. Most places are found while scrolling
TikTok, and leaving it is the part that gets put off. Feature 006 did this for Android and was removed; both partners use iPhones.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Save without opening the app (Priority: P1)

A partner watches a food video, taps "Chia sẻ" and then "Lưu quán". A message says "Đã lưu Lẩu Cô Ba, Quận 1." and the video goes on. The place is
on the list of both.

**Why this priority**: It is the feature: the step that costs the most is leaving what one is doing.

**Independent Test**: Share a link the way a phone does, without being signed in to the app: the place is on the list as added by that partner,
and sharing it again only says that it is there.

**Acceptance Scenarios**:

1. **Given** the phone is set up, **When** a partner shares a TikTok video or a Google Maps place to "Lưu quán", **Then** it is saved as
   "Dán link" would save it, and a message names it.
2. **Given** a video that does not name the place, **When** it is shared, **Then** it is saved under a guessed name and the message says so.
3. **Given** the link is on the list already, **When** it is shared, **Then** nothing is saved and the message says so, for a blacklisted place
   also who did it and why.
4. **Given** something without a usable link, **When** it is shared, **Then** nothing is saved and the message says why.
5. **Given** a copied link and nothing shared, **When** "Lưu quán" is started from the home screen or by voice, **Then** it uses the copied one.

---

### User Story 2 - Set it up once (Priority: P1)

The app shows three steps: install the shortcut, copy the key into it, try it. After that the partner never comes back to the page, unless to turn
it off.

**Why this priority**: The first story needs it once per phone. It has to be short, or a lazy partner stops there.

**Independent Test**: Follow the page on an iPhone that never had the shortcut; share a place at the end.

**Acceptance Scenarios**:

1. **Given** an iPhone, iPad or Mac, **When** a partner opens "Dán link", **Then** a line leads to the setup. Elsewhere it is not there.
2. **Given** the setup, **When** the partner taps "Chép khoá", **Then** a key of their own is made and copied, with one tap.
3. **Given** a phone that is set up, **When** the partner opens the page, **Then** it says since when it is on and when it was last used.
4. **Given** a lost phone, **When** the partner taps "Tắt" or makes a new key, **Then** the shortcut on that phone stops working and says so.

---

### Edge Cases

- The key was turned off or replaced: the message says to set it up again.
- No connection: the iPhone says so itself; nothing is saved.
- Too many links in an hour: the message says when to go on (as in feature 003).
- Text around the link, like the name and address Google Maps adds: only the link counts.
- The phone does not let the app copy: the key is shown to copy by hand.
- Somebody else gets the shortcut: it has no key in it.
- Somebody gets a key: they can add places in that partner's name, and nothing else, until it is turned off.

## Requirements *(mandatory)*

### Functional Requirements

**Saving**

- **FR-001**: A partner MUST be able to save the place behind a TikTok or Google Maps link from the share sheet of an iPhone, iPad or Mac,
  without opening or being signed in to the app, by the rules of feature 013.
- **FR-002**: Every attempt MUST end in one sentence: the saved name with its area, that the name is guessed, that the place is already there (and
  who blacklisted it and why), or the reason nothing was saved.
- **FR-003**: The place MUST be recorded as added by the partner whose key was used.

**Key**

- **FR-004**: A partner MUST be able to make a key for themselves, copy it with one tap, replace it and turn it off. There is at most one per
  partner, and it is shown only when it is made.
- **FR-005**: A key MUST allow saving a place and nothing else. It MUST NOT open the app or reveal more than FR-002.
- **FR-006**: The app MUST show whether a key is on, since when, and when it was last used.
- **FR-007**: The shortcut that is handed out MUST NOT contain a key.

**Setup**

- **FR-008**: The setup MUST take at most three steps on one page, reached from "Dán link" on Apple devices only.

### Key Entities

- **Share key**: belongs to one partner; when it was made and last used. The key itself is not stored, only its fingerprint.
- **Shortcut "Lưu quán"**: sends what was shared together with the key and shows the answer; the same for both partners.

## Success Criteria *(mandatory)*

- **SC-001**: From a video to a saved place takes three taps and opens the app 0 times.
- **SC-002**: In 10 shared links of saveable places, the message comes within 15 seconds.
- **SC-003**: Setting up a phone takes less than two minutes, once.
- **SC-004**: The feature costs nothing per month.

## Assumptions

- Android is out of scope; the owner removed that way in feature 006.
- iPhones do not offer web apps in the share sheet, so it takes Apple's app Phím tắt, which every iPhone has.
- TikTok puts the share sheet behind "Khác" in its own share menu.
- Undo is not part of the message; a wrong place is removed in the app.
- The interface is in Vietnamese.
