# Feature Specification: Chosen Tags Stay

**Feature Branch**: `027-tags-stay`

**Created**: 2026-12-28

**Status**: Implemented on 2026-12-27 (#12, #14, #16). This spec was written afterwards and describes how the app works now.

**Input**: Problem report: a tag disappeared after an accidental tap, and later again.

In the form of a place, one tap on a chosen tag took it off, and so did the delete key in the empty tag field. Both happened by accident, without
a word, and a tag typed there and never saved was gone for good.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - An accident takes nothing away (Priority: P1)

A partner scrolls through the form and touches a chosen tag, or presses the delete key once too often while correcting a typo. The tags stay.

**Why this priority**: The loss is only noticed later, if at all.

**Independent Test**: Choose a tag, tap its name, and press the delete key in the empty tag field: the tag is still there.

**Acceptance Scenarios**:

1. **Given** a chosen tag, **When** its name is tapped, **Then** nothing happens.
2. **Given** an empty tag field, **When** the delete key is pressed or held, **Then** the chosen tags stay.
3. **Given** a chosen tag, **When** its x is tapped, **Then** it is taken off.

---

### User Story 2 - Take it back (Priority: P1)

A partner tapped the x of the wrong tag. A message names the tag and offers "Hoàn tác".

**Why this priority**: The x can also be hit by accident.

**Independent Test**: Take off a tag that was typed in this form, tap "Hoàn tác": it is back. Take it off again: it is the first of the tags to choose from.

**Acceptance Scenarios**:

1. **Given** a tag was taken off, **When** "Hoàn tác" is tapped within 8 seconds, **Then** it is back where it was.
2. **Given** the message is gone, **When** the partner looks at the tags to choose from, **Then** the ones taken off come first, also one that was never saved.
3. **Given** several tags were taken off one after the other, **When** the message shows, **Then** it is about the last one, and the others are among the tags to choose from.

---

### Edge Cases

- The tag was added again by hand before "Hoàn tác" was tapped: it is not there twice.
- The form is left: the message goes with it.
- A keyboard is used: after a tag is added or taken off, the tag field has the focus.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Only the x of a tag MUST take it off. It MUST have a tap area of its own and react to the mouse by itself.
- **FR-002**: The delete key MUST only edit the text in the tag field.
- **FR-003**: Taking a tag off MUST name it in a message with "Hoàn tác" for 8 seconds. Undoing MUST put it back in its place among the others.
- **FR-004**: Tags taken off MUST come first among the tags to choose from while the form is open, also those that exist nowhere else.
- **FR-005**: The rules MUST be the same when adding and when editing a place.

## Success Criteria *(mandatory)*

- **SC-001**: No single tap or key takes a tag off, except on its x.
- **SC-002**: A tag taken off by mistake is back with one tap.

## Assumptions

- Nothing is stored until the form is saved, as before. Leaving without saving is the subject of [feature 031](../031-unsaved-text/spec.md).
