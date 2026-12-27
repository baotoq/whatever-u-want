# Feature Specification: One Look for the Whole App

**Feature Branch**: `025-luma-look`

**Created**: 2026-12-28

**Status**: Implemented on 2026-12-27 (#1, #3, #12, #15). This spec was written afterwards and describes how the app works now.

**Input**: Feature request: "Kiếm một design system rồi áp thử", after links on the home screen that nobody recognised as buttons.

The screens were built one feature at a time. Links looked like labels, the same tag was black on one page and white on another, and on a computer
nothing showed that it could be clicked. The app needs one look, and things to tap have to look like it.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See what can be tapped (Priority: P1)

A partner looks at any screen and knows what is a button. On a phone it is large enough for a finger; on a computer it answers to the mouse.

**Why this priority**: What is not recognised as a button is not used, whatever it can do.

**Independent Test**: Go through every screen on a phone and on a computer. Everything that does something has a border, a filled shape or an
icon, and with a mouse shows the hand and changes its colour.

**Acceptance Scenarios**:

1. **Given** the home screen on a phone 320 px wide, **When** it opens, **Then** the buttons to the other pages have a border and an icon and fit in one line.
2. **Given** a computer, **When** the mouse is over something that can be clicked, **Then** it shows the hand and reacts.
3. **Given** a row of choices, **When** one is chosen, **Then** nothing in the row moves.
4. **Given** a small icon button, **When** it is tapped a little beside the icon, **Then** it still works.

---

### User Story 2 - The same thing looks the same (Priority: P2)

Cards, buttons, sheets and messages share one shape, one shadow and calm, neutral colours on every page.

**Why this priority**: It makes the app pleasant and predictable, but nothing depends on it.

**Independent Test**: Open a place with a tag, then its edit page: the tag has the same colour on both.

**Acceptance Scenarios**:

1. **Given** any two pages, **When** they are compared, **Then** cards, buttons and fields have the same shapes, spacing and colours.
2. **Given** a tag that belongs to a place, **When** it shows on a card, on the page of the place or in its form, **Then** it is light grey everywhere.

---

### Edge Cases

- In the filters, chosen tags stay among the others in one row. There a chosen one is black, because light grey could not be told apart.
- Something that cannot be used right now, for example without a connection, does not show the hand.
- Somebody uses a keyboard: what has the focus is outlined.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: All screens MUST use one design system. A new screen MUST be built from its parts.
- **FR-002**: Colours MUST be neutral. The screens MUST NOT be orange; red is kept for rejecting, deleting and errors.
- **FR-003**: Everything that can be tapped MUST look like a button or a card, never like plain text.
- **FR-004**: With a mouse, everything enabled that can be clicked MUST show the hand and react when the mouse is over it.
- **FR-005**: Choosing something MUST NOT change its size or move what is around it.
- **FR-006**: Icon buttons in headers, lists and dialogs MUST react to a tap within about 44 px, also when they are drawn smaller.
- **FR-007**: The same thing MUST have the same colour on every page. The filters are the one exception (see Edge Cases).
- **FR-008**: The look MUST NOT change what the app does.

## Success Criteria *(mandatory)*

- **SC-001**: All pages use the same parts; none has a button or a card drawn differently.
- **SC-002**: At a width of 320 px no button is cut off and no page scrolls sideways.
- **SC-003**: The feature costs nothing per month.

## Assumptions

- "Luma" was understood as the style of that name in the component library the app already used, not the website for events.
- The couple uses the app on phones and on a computer.
- The app has a light look only; the phone's dark mode does not change it.
