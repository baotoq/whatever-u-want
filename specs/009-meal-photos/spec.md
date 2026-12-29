# Feature Specification: Meal Photos

**Feature Branch**: `009-meal-photos`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Ảnh món ăn: mỗi lần ăn gắn một tấm vào lịch sử. Phải xem gói miễn phí nào đủ
chỗ chứa ảnh."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Add a photo to a meal (Priority: P1)

After eating, a partner opens "Lịch sử ăn uống", taps "Thêm ảnh" on the lock-in, and takes a photo or picks
one from the phone. A moment later the photo shows on that entry for both partners.

**Why this priority**: It is the feature. The history already says where and when they ate; a photo makes it
worth looking at again.

**Independent Test**: Lock in a place, add a photo from the phone's library, open the history on the other
partner's phone, and see the same photo on the same entry with who added it.

**Acceptance Scenarios**:

1. **Given** a lock-in without a photo, **When** a partner taps "Thêm ảnh" and picks or takes a photo,
   **Then** a preview shows at once, and the photo is on the entry for both partners when sending finishes.
2. **Given** a lock-in made by one partner, **When** the other partner adds the photo, **Then** it is accepted
   and shown with the name of the partner who added it.
3. **Given** a photo on an entry, **When** a partner taps it, **Then** it opens full screen and can be closed
   to return to the same place in the history.
4. **Given** sending fails, **When** the partner looks at the entry, **Then** the app says so, keeps the chosen
   photo and offers to try again, and the lock-in itself is unchanged.
5. **Given** a photo taken with location data, **When** it is saved, **Then** the stored photo contains no
   location or phone details.

---

### User Story 2 - Change or remove a photo (Priority: P2)

A blurry photo or the wrong one can be replaced or removed by either partner.

**Why this priority**: Mistakes happen, and a photo one partner dislikes should not be stuck there. Adding
photos is useful without it.

**Independent Test**: Add a photo, replace it from the other partner's phone, then remove it; both phones show
each change, and the old photo can no longer be opened.

**Acceptance Scenarios**:

1. **Given** an entry with a photo, **When** either partner picks "Đổi ảnh" and chooses another, **Then** the new
   photo takes its place and shows who added it; if sending fails, the old photo stays.
2. **Given** an entry with a photo, **When** either partner picks "Xoá ảnh" and confirms that it cannot be undone,
   **Then** the photo is gone for both and the lock-in stays.
3. **Given** a lock-in with a photo, **When** the lock-in is deleted, **Then** the confirmation says the photo goes
   too, and both are deleted.

---

### User Story 3 - What did we eat there? (Priority: P3)

A place's detail view shows the photos from past meals there, newest first, so the partners can remember what
they had before going again.

**Why this priority**: Helpful when deciding, but the same photos are already in the history.

**Independent Test**: Add photos to three meals at one place and one at another; the first place's detail view
shows exactly its three, newest first, each with its date.

**Acceptance Scenarios**:

1. **Given** a place with photos from several meals, **When** its detail view opens, **Then** they show newest first
   with their dates, and tapping one opens it full screen.
2. **Given** a place without photos, **When** its detail view opens, **Then** no empty photo section shows.

---

### User Story 4 - Add it where you already are (Priority: P1)

*Added 2026-12-29. Owner: "Tao cần chỗ up hình sau khi ăn." The button of story 1 was only in "Lịch sử", where it was not found.*

Right after eating, or the day after, a partner opens the app and taps "Thêm ảnh" on the home screen: on the card of today's meal,
or under the line about the last meal.

**Why this priority**: A photo that needs a trip to the history is not taken.

**Independent Test**: Lock in a place for today, add a photo from the home screen, and see it there, in the history and on the place.

**Acceptance Scenarios**:

1. **Given** a meal locked in for today, **When** the home screen opens, **Then** its card has "Thêm ảnh", or its photo once it has one.
2. **Given** the line about the last meal, **When** that meal has no photo, **Then** "Thêm ảnh" is under it, and works the same.
3. **Given** a photo on the home screen, **When** it is tapped, **Then** it can be replaced or removed as in the history.

### Edge Cases

- The photo is very large: it is made smaller on the phone before sending; the partner does nothing.
- The photo is in a format the phone can show but others cannot (for example HEIC): it is converted. If the phone
  cannot read it, the app says the photo cannot be used.
- The file is not a photo, or only claims to be one: it is refused.
- A photo taken sideways shows the right way up.
- Both partners add a photo to the same entry at the same moment: the later one stays, as when replacing.
- The lock-in is deleted by the other partner while a photo is being sent: the photo is not kept, and the app says
  the lock-in is gone.
- The partner leaves the screen while sending: the photo may be lost, the lock-in is not, and no half photo shows.
- The place is blacklisted or removed later: its meals keep their photos in the history.
- No connection: "Thêm ảnh" is disabled as every other change in feature 007, and entries with a photo that is not on
  the phone show a placeholder.
- The free storage is full: adding is refused with a clear message; everything else keeps working.
- Several meals on the same day: each has its own photo.

## Requirements *(mandatory)*

### Functional Requirements

**Adding**

- **FR-001**: Either partner MUST be able to add a photo to any lock-in in the history, whoever made it and however
  long ago, by taking one or choosing one from the phone.
- **FR-002**: A lock-in MUST have at most one photo.
- **FR-003**: The system MUST record which partner added the photo and when, and show the partner's name with it.
- **FR-004**: The photo MUST be reduced before sending, so that a stored photo is at most 500 KB and its longest side
  at most 1600 pixels.
- **FR-005**: Location, camera and phone details MUST be removed before the photo is stored, whatever the phone sent.
- **FR-006**: The system MUST accept only real photos and MUST check this itself, not trust the file's name or type.
- **FR-007**: While sending, the partner MUST see progress and MUST be able to keep using the app. A failed sending
  MUST offer a retry without choosing the photo again while the screen is open.

- **FR-018**: The home screen MUST offer the same adding, viewing, replacing and removing for today's meal and for the last meal it names.

**Viewing**

- **FR-008**: The history MUST show a small version of each photo on its entry and the full photo on tap. Loading
  photos MUST NOT delay the text of the history.
- **FR-009**: A place's detail view MUST show the photos of its lock-ins, newest first, with their dates, up to 12
  with the rest on request.
- **FR-010**: Every photo MUST have a text description for screen readers, made of the place's name and the date.

**Changing and deleting**

- **FR-011**: Either partner MUST be able to replace or remove any photo; removing MUST ask for confirmation.
- **FR-012**: Deleting a lock-in MUST delete its photo. Removing or blacklisting a place MUST NOT.
- **FR-013**: A replaced or removed photo MUST be deleted from storage within a day and MUST NOT open any more, also
  for someone who kept its address.

**Privacy, offline and cost**

- **FR-014**: Photos MUST open only for a signed-in partner. No photo may have a public address.
- **FR-015**: Signing out MUST remove any photo kept on the phone by the app.
- **FR-016**: Photos MUST NOT be sent to any service other than the one that stores them.
- **FR-017**: The feature MUST stay within free plans that need no card. When space runs out it MUST refuse new photos
  and MUST NOT cause a charge or stop other features.

### Key Entities

- **Meal photo**: one photo of one lock-in: who added it, when, its size, and a small version. Deleted with the
  lock-in.
- **Pick (lock-in)**: as in feature 002; has no or one photo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A partner can add a photo to today's lock-in in under 15 seconds from opening the history, not counting
  taking the photo.
- **SC-002**: On a normal mobile connection, 95% of photos are saved within 5 seconds.
- **SC-003**: The history's text shows as fast with 30 photos on the page as without.
- **SC-004**: In a check of 10 photos taken with location on, 0 stored photos contain location data.
- **SC-005**: Someone who is not signed in can open 0 photos, also with a copied address.
- **SC-006**: At one photo a day, the free space lasts at least 5 years.
- **SC-007**: The feature costs nothing per month.

## Assumptions

- One photo per lock-in, as the owner described. Several per meal, captions, albums and video are out of scope.
- Photos belong to lock-ins. A meal that was never locked in has no photo; a photo for a place itself is out of scope.
- Either partner may change or remove any photo, matching the owner's choice for lock-ins in feature 005.
- No reminder asks for a photo; reminders belong to a later phase of the constitution.
- Photos are not part of the stored offline list of feature 007; those seen recently may still show.
- Free space was checked on 2026-12-22: the current database plan includes 1 GB for data and 5 GB for files. A
  shrunk test photo took about 160 KB with its small version, so a photo a day is about 60 MB a year (plan research
  R1 and R2).
- The interface is in Vietnamese.
