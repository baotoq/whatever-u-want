# Feature Specification: Going Back Goes Back

**Feature Branch**: `030-going-back`

**Created**: 2026-12-28

**Status**: Implemented on 2026-12-27 (#18). This spec was written afterwards and describes how the app works now.

**Input**: Problem report: after leaving the edit page, swiping back opens the edit page again.

The arrow at the top of a page opened the page before as if it were a new one. The phone then remembered list, place, edit page, place, and a
swipe back from the place led to the edit page that had just been left.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Out of the edit page for good (Priority: P1)

A partner opens a place from the list, edits it, and leaves with the arrow or by saving. One swipe back leads to the list.

**Why this priority**: It happens with every edit.

**Independent Test**: List → place → "Sửa" → arrow → swipe back: the list shows. The same with "Lưu thay đổi" instead of the arrow.

**Acceptance Scenarios**:

1. **Given** the edit page opened from a place, **When** it is left with the arrow, **Then** the place shows, and going back once more shows the page before it.
2. **Given** the same, **When** the change is saved, **Then** the same happens.
3. **Given** the edit page was opened directly, **When** it is left with the arrow, **Then** the place shows and the edit page cannot be reached by going back.

---

### User Story 2 - The arrow and the swipe agree (Priority: P2)

On every page the arrow leads where the swipe leads, when that is the page it names.

**Why this priority**: The same loop was on all pages, but it disturbs less there.

**Independent Test**: Filter the list, open a place, tap the arrow: the list is still filtered.

**Acceptance Scenarios**:

1. **Given** a place opened from a filtered list, **When** the arrow is tapped, **Then** the list shows with the same filters.
2. **Given** a page reached from another page than the one its arrow names, **When** the arrow is tapped, **Then** the named page shows.

---

### Edge Cases

- A browser that does not tell what the page before was: the arrow still never leads back into the edit page; the place can then be in the
  history twice.
- The arrow is opened in a new tab: it works as a link.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Leaving a page with its arrow MUST NOT add a page to the history.
- **FR-002**: When the page before is the one the arrow names, the arrow MUST do the same as going back.
- **FR-003**: Otherwise it MUST replace the current page with the named one.
- **FR-004**: Saving an edited place MUST leave the form in the same way.
- **FR-005**: All pages, also those to come, MUST use the same arrow.

## Success Criteria *(mandatory)*

- **SC-001**: From a place that was just edited, going back once leaves it.
- **SC-002**: No page has an arrow of its own.

## Assumptions

- A page is the same when its path and the parameters the arrow names are the same. Other parameters, such as filters, may differ.
