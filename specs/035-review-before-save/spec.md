# Feature Specification: Review Before Saving a Pasted Link

**Feature Branch**: `035-review-before-save`

**Created**: 2026-12-31

**Status**: Draft

**Input**: User description: "Tao muốn nút lưu để tránh bấm nhầm. Detect xong hiện luôn, xong rồi hiện thêm vài nút giống như trên mà suggest để
bấm luôn."

Replaces the immediate saving of feature 013 (its FR-001 and FR-004 to FR-006 where they differ). A link also rarely says whether a place is a
café, sells sweets or is cheap; one tap should.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Nothing is saved by accident (Priority: P1)

A partner taps "Dán link". The card shows what the link gives. The place is saved only with "Lưu quán".

**Independent Test**: Paste a Maps link and close the card: the list is unchanged. Paste it again and tap "Lưu quán": it is there.

**Acceptance Scenarios**:

1. **Given** a copied link, **When** a partner taps "Dán link", **Then** the card shows name, area, dishes, tags and the video's cover, and nothing is saved.
2. **Given** the card, **When** the partner taps "Thôi" or closes it, **Then** nothing is saved.
3. **Given** the card, **When** the partner corrects the name and taps "Lưu quán", **Then** the place is saved under that name.
4. **Given** a place just saved, **When** the partner taps "Hoàn tác" in the message, **Then** it is removed.
5. **Given** a link that is saved already, **When** it is pasted, **Then** the existing place is shown, and "Vẫn thêm" leads to the card.

### User Story 2 - Say what kind of place it is with a tap (Priority: P1)

The card offers a few common tags, such as "cà phê", "đồ ngọt", "vỉa hè" and "rẻ", next to the ones found in the link.

**Independent Test**: Paste a link, tap "vỉa hè" and "rẻ", save: the place has both tags.

**Acceptance Scenarios**:

1. **Given** the card, **When** a partner taps a suggested tag, **Then** it is chosen and stays where it is; a second tap takes it back.
2. **Given** a tag found in the link, **When** the partner takes it off and saves, **Then** the place does not have it, and the app does not fill it in again.

### Edge Cases

- Saving fails: the card stays with everything changed in it.
- A tap next to the card does not close it.
- A suggested tag the couple deleted or renamed is not offered.
- The cover cannot be shown: the card has no picture; saving still tries to store it.

## Requirements *(mandatory)*

- **FR-001**: Reading a link MUST NOT save anything. Only "Lưu quán" does.
- **FR-002**: The name MUST be editable and the tags changeable before saving.
- **FR-003**: At most seven common tags MUST be suggested, only ones that exist and that the link did not give.
- **FR-004**: Saving MUST NOT read the link again or count against the limit of links per hour.
- **FR-005**: The cover MUST be downloaded by the app only from TikTok, as in feature 013, whatever address is sent.
- **FR-006**: The shortcut of feature 018 keeps saving at once, because it has no screen to ask on.

## Out of scope

- Choosing the price band or other fields in the card; the edit page has them.

## Success Criteria *(mandatory)*

- **SC-001**: A copied link is saved with 3 taps, one of them the phone's own "Dán".

## Assumptions

- The suggested tags are a fixed list chosen while building; the owner named "đồ ngọt", "cà phê", "vỉa hè" and "rẻ".
