# Feature Specification: Dishes Picked from a List

**Feature Branch**: `037-dish-picker`

**Created**: 2026-12-31

**Status**: Draft

**Input**: User description: "cái chỗ để điền món tao không muốn nhập tay nữa, tao muốn list một list để tao chọn luôn, hoặc là tag gì đó whatever. Càng lười càng tốt."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pick dishes with taps (Priority: P1)

A partner adds or edits a place and taps its dishes instead of typing them.

**Independent Test**: Add a place and choose two dishes without opening the keyboard for them: both are on the place.

**Acceptance Scenarios**:

1. **Given** the place form, **When** a partner taps an offered dish, **Then** it is chosen and leaves the offered ones.
2. **Given** a place named "Bánh canh cua ...", **When** the form offers dishes, **Then** "bánh canh cua" comes first.
3. **Given** a chosen dish, **When** its x is tapped, **Then** it comes off, and "Hoàn tác" puts it back where it was.
4. **Given** "Xem tất cả món", **When** a partner opens it, **Then** every dish is there by kind, and several can be chosen before closing.

### User Story 2 - A dish that is not in the list (Priority: P2)

A partner types a dish once; from then on it can be picked at other places too.

**Acceptance Scenarios**:

1. **Given** the search box, **When** "bun rieu" is typed, **Then** "bún riêu" is offered.
2. **Given** a dish nobody listed, **When** it is typed, **Then** it can be added, and later places offer it under "Món đã tự thêm".

### Edge Cases

- Text left in the box when saving is saved as a dish; it is also part of an unsaved draft.
- Dishes saved earlier as free text appear as chosen, split at commas, and are not changed until edited.
- A TikTok link fills the dishes as before.
- Without the stored copy of the places, only the built-in list is offered.

## Requirements *(mandatory)*

- **FR-001**: The form MUST offer dishes to tap, ordered by the place's name, its chosen tags, how many saved places have the dish, then popularity.
- **FR-002**: The form MUST give access to every known dish, grouped by kind.
- **FR-003**: A dish outside the list MUST still be possible, and MUST be offered at other places once saved.
- **FR-004**: Taking a dish off MUST need its own target and MUST be undoable.
- **FR-005**: The limit of 300 characters for all dishes together MUST hold, and be told before saving.

## Success Criteria *(mandatory)*

- **SC-001**: A common dish is added with one tap.

## Assumptions

- The built-in list is the one the TikTok reader uses. Dish names are data, so they stay Vietnamese when the app is in English.
