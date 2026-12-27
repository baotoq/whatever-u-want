# Feature Specification: Unsaved Text Is Not Lost

**Feature Branch**: `031-unsaved-text`

**Created**: 2026-12-28

**Status**: In review as #21, not merged when this was written. The code came before this spec; it describes what #21 does.

**Input**: Feature request: "Chống mất chữ khi đang sửa."

Leaving the form of a place lost everything typed in it, without a word. A tap on the arrow was enough, or a swipe from the edge of the screen
that was meant to scroll.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Asked before leaving (Priority: P1)

A partner has typed a note and taps the arrow. The app asks "Thoát mà chưa lưu?" and stays or leaves as they choose.

**Why this priority**: It stops the loss before it happens, wherever a tap leads away.

**Independent Test**: Change the note of a place and tap the arrow: the question shows. "Ở lại sửa tiếp" keeps the text, "Thoát, không lưu" leaves
without saving.

**Acceptance Scenarios**:

1. **Given** something was changed, **When** the arrow, the name of the app, a link or "Đăng xuất" is tapped, **Then** the app asks first.
2. **Given** nothing was changed, or it was changed back, **When** the form is left, **Then** the app does not ask.
3. **Given** the question, **When** "Thoát, không lưu" is tapped, **Then** the tap does what it was meant to do and the text is dropped.

---

### User Story 2 - Kept after a swipe (Priority: P1)

A partner swipes back by accident. The form is gone, but a message says that the text is kept, and "Sửa tiếp" leads back to it.

**Why this priority**: Web pages cannot stop a swipe, and it is the most common accident on a phone.

**Independent Test**: Type a note, go back with the browser, tap "Sửa tiếp": the note is in the form.

**Acceptance Scenarios**:

1. **Given** unsaved text, **When** the partner swipes back, **Then** a message offers the way back for 10 seconds.
2. **Given** the message is gone, the page was reloaded or the phone closed the app, **When** the same form is opened again, **Then** the text is in it and the form says so.
3. **Given** the text is back, **When** "Bỏ phần này" is tapped, **Then** the form shows what is saved, and "Hoàn tác" brings the text back.

---

### User Story 3 - The other partner's changes stay (Priority: P2)

While the text was waiting, the other partner changed the dishes. Both are in the form.

**Why this priority**: Rare, but it would silently undo the other one's work.

**Independent Test**: Type a note, swipe back, change the dishes from the other phone, open the form again and save: note and dishes are both saved.

**Acceptance Scenarios**:

1. **Given** kept text and a newer change of another field, **When** the form is opened, **Then** only the fields that were typed in come from the kept text.
2. **Given** both changed the tags, **When** the form is opened, **Then** tags added or taken off in the kept text are applied to the newer ones.

---

### Edge Cases

- Both changed the same field: the kept text wins in the form; nothing is saved before "Lưu".
- Each place keeps its own text, and so does "Thêm quán".
- Saving, dropping the text or signing out removes it from the phone. A session that ended by itself does not.
- The phone cannot store anything: the question still comes; after a swipe the text is gone.
- A link opened in a new tab does not leave the form, so there is no question.

## Requirements *(mandatory)*

### Functional Requirements

**Leaving**

- **FR-001**: A tap that leaves a form with unsaved changes MUST ask first. Staying MUST be the default.
- **FR-002**: The app MUST NOT ask when what is in the form equals what is saved.
- **FR-003**: Leaving in a way that cannot be stopped MUST keep the text and offer the way back.

**Keeping**

- **FR-004**: Unsaved text MUST be kept on the phone, one per place and one for a new place, and MUST survive a reload.
- **FR-005**: Opening the form MUST put it back and say so, with a way to drop it that can be undone.
- **FR-006**: Only fields that were changed MUST be put back.
- **FR-007**: Saving, dropping and signing out MUST remove it.

**Access and history**

- **FR-008**: Kept text MUST NOT be sent to the server and MUST only be shown to a signed-in partner.
- **FR-009**: Asking and coming back MUST NOT add pages that going back would lead to again (feature 030).

### Key Entities

- **Kept text**: what a form held when it was opened and what it holds now, for one place or a new one; only on the phone.

## Success Criteria *(mandatory)*

- **SC-001**: No tap inside the app drops typed text without a question.
- **SC-002**: After an accidental swipe the text is back in the form with one tap.
- **SC-003**: Leaving an unchanged form takes no extra tap.

## Assumptions

- Only the form of a place is long enough to need this.
- The text stays on the phone it was typed on.
- It is kept without an end date.
