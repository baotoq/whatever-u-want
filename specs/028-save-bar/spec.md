# Feature Specification: The Save Button Stays on the Screen

**Feature Branch**: `028-save-bar`

**Created**: 2026-12-28

**Status**: Implemented on 2026-12-27 (#17, #19). This spec was written afterwards and describes how the app works now.

**Input**: Feature request: save a place without scrolling to the end of the form.

With 30 ready-made tags (feature 026) the form of a place is longer than the screen. Correcting one word meant scrolling past all the tags to
find the button.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Save from anywhere in the form (Priority: P1)

A partner opens the edit page, changes a word and taps "Lưu thay đổi", which is at the bottom of the screen all the time.

**Why this priority**: It is the feature.

**Independent Test**: Open the edit page of a place on a phone: without scrolling, the save button is in view and saves.

**Acceptance Scenarios**:

1. **Given** the form for adding or editing, **When** it opens, scrolls or grows, **Then** the save button is at the bottom of the screen.
2. **Given** a field has the focus, **When** the browser scrolls it into view, **Then** the bar does not cover it.
3. **Given** saving fails, **When** the partner looks at the button, **Then** the reason is next to it.

---

### User Story 2 - Save while typing (Priority: P1)

The keyboard of the phone is open. The button sits right above it.

**Why this priority**: Editing is typing. Behind the keyboard the button is as far away as before.

**Independent Test**: Open the keyboard in the form: the button is completely visible above it. Close it: the button is back at the bottom.

**Acceptance Scenarios**:

1. **Given** the keyboard opens, **When** the form shows, **Then** the button is right above it, also while scrolling.
2. **Given** the keyboard closes, **When** the form shows, **Then** the button is at the bottom of the screen, with no gap.

---

### Edge Cases

- An iPhone with a home bar: the button keeps clear of it.
- No connection: the button is disabled and the bar says why.
- A name is missing: saving goes to the field that needs attention.
- The form is shorter than the screen: the button follows the form.
- The page is zoomed in with two fingers: the bar is not moved.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The save button MUST be visible at any position of the form, when adding and when editing a place.
- **FR-002**: With the on-screen keyboard open it MUST be directly above the keyboard, on iPhones too.
- **FR-003**: The reason why saving failed or is not possible MUST show in the bar.
- **FR-004**: The bar MUST NOT cover the field that has the focus and MUST NOT let the form show through.
- **FR-005**: What happens on saving MUST NOT change.

## Success Criteria *(mandatory)*

- **SC-001**: Saving takes no scrolling, wherever the partner is in the form.
- **SC-002**: With the keyboard open the button is completely visible.

## Assumptions

- Other forms of the app are short and keep their buttons.
- The behaviour on a real iPhone keyboard was not tried before the change went live.
