# Feature Specification: Regulars

**Feature Branch**: `024-regulars`

**Created**: 2026-12-28

**Status**: Implemented on 2026-12-27 and 28 (#2, #6, #20). This spec was written afterwards and describes how the app works now.

**Input**: Feature request: "Một nút để đánh dấu quán quen", then a filter for them, then "Quán quen" as the step after "Đã đi".

Some places are more than visited: the couple goes back to them again and again. The list showed them like any other place they had been to
once, so nobody could tell them apart or ask the app for one of them.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Mark a regular (Priority: P1)

A partner opens a place and taps "Quán quen", the third step after "Muốn thử" and "Đã đi". Both partners see it on the place from then on.

**Why this priority**: It is the feature. The other story has nothing to show without it.

**Independent Test**: Tap "Quán quen" on a place marked "Muốn thử". Its card in the list says "⭐ Quán quen" and no longer "Muốn thử" or
"Đã đi". Tap "Đã đi": the card says that instead.

**Acceptance Scenarios**:

1. **Given** a place marked "Muốn thử" or "Đã đi", **When** a partner taps "Quán quen", **Then** it is a regular for both partners and counts as visited.
2. **Given** a regular, **When** a partner taps "Đã đi", **Then** it is no regular any more and stays visited.
3. **Given** a regular, **When** a partner taps "Muốn thử", **Then** it is neither a regular nor visited.
4. **Given** a regular, **When** its card or its pin on the map shows, **Then** it carries the star, and the card has one label, not two.

---

### User Story 2 - Only regulars (Priority: P2)

Nobody wants an experiment tonight. A partner opens "Lọc", taps "⭐ Quán quen", and the list, or "Hôm nay ăn gì?", keeps to regulars.

**Why this priority**: It makes the mark useful for deciding, but the mark already helps without it.

**Independent Test**: With one regular and two other places under the same tag, filter by the tag and "Quán quen": one place in the list, and
the picker has nothing else to change to.

**Acceptance Scenarios**:

1. **Given** the filter "Quán quen", **When** the list shows or the picker draws, **Then** only regulars come up.
2. **Given** "Quán quen" together with "Muốn thử", **When** it is applied, **Then** places that are either one come up.
3. **Given** the filter "Đã đi" alone, **When** it is applied, **Then** regulars are included, because they have been there.
4. **Given** no connection, **When** the list is filtered, **Then** it gives the same places as online.

---

### Edge Cases

- A regular is rejected: the switch and the star are gone, and no filter for regulars finds it. When it is restored, it is a regular again.
- A partner taps "Đã ăn rồi" in the picker on a regular: it stays a regular.
- A partner says they did not go after all: a regular does not go back to "Muốn thử".
- A regular was still "Muốn thử" from the time when the two were separate: it became "Đã đi" when the third step came.

## Requirements *(mandatory)*

### Functional Requirements

**Marking**

- **FR-001**: The page of a place MUST offer "Muốn thử", "Đã đi" and "Quán quen" as one switch, one tap each.
- **FR-002**: A regular MUST always count as visited. Going back to "Muốn thử" MUST end being a regular.
- **FR-003**: The mark MUST be set by hand and shared by both partners. The app MUST NOT set it by counting meals.
- **FR-004**: A rejected place MUST NOT be shown, filtered or changed as a regular. The mark MUST come back when the place is restored.
- **FR-005**: What the app changes by itself (features 011 and 016) MUST NOT take the mark away.

**Finding**

- **FR-006**: The filters of the list and of the picker MUST offer "Quán quen" next to the other statuses. Several chosen statuses MUST match a
  place that is any of them; other filters MUST narrow the result as before.
- **FR-007**: The filter MUST work offline with the same result.

**Access**

- **FR-008**: Only signed-in partners MUST be able to see or change it.

### Key Entities

- **Regular**: a mark on a place, on top of "Đã đi".

## Success Criteria *(mandatory)*

- **SC-001**: Marking a regular, or taking the mark away, takes one tap on the page of the place.
- **SC-002**: Every regular in the list is told apart without opening it.
- **SC-003**: Filtering by regulars never shows a rejected place.

## Assumptions

- Being a regular does not make a place more likely in the picker. Ratings (feature 012) and taste (feature 015) do that.
- Who marked it is kept only as the last change of the place, and is not shown.
- An automatic mark, such as three meals in 90 days, was offered and not chosen.
