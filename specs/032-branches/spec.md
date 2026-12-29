# Feature Specification: Branches of a Place

**Feature Branch**: `032-branches`

**Created**: 2026-12-29

**Status**: Draft

**Input**: User description: "Ví dụ như một quán có nhiều chi nhánh thì tao cũng muốn support ví dụ như nhiều quận chẳng hạn, nhiều Google Maps."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Save the branches of a place (Priority: P1)

A partner adds more addresses to a place, each with its own Google Maps link and area. It stays one place, with one status, one rating and one history.

**Why this priority**: It is the feature.

**Independent Test**: Save a place with a link in Quận 1 and a branch with a link in Quận 3: its page lists both, each opening its own link.

**Acceptance Scenarios**:

1. **Given** the form of a place, **When** a Maps link is pasted into a branch, **Then** its area is filled in, unless the partner typed one.
2. **Given** a place with branches, **When** it is edited, **Then** branches can be added, changed and removed, and unsaved changes are kept like the rest of the form.
3. **Given** a link that belongs to a branch of a saved place, **When** it is pasted for another place, **Then** the app warns that it is already saved.

### User Story 2 - Go to the right one (Priority: P1)

Wherever the app says where a place is, every branch counts.

**Why this priority**: Without it, a place 500 m away is shown as 9 km away because its first address is.

**Independent Test**: Stand next to the second branch: "Gần đây" shows the place with that branch's distance and area.

**Acceptance Scenarios**:

1. **Given** a filter by area, **When** any branch is in it, **Then** the place matches, online, offline and in the picker.
2. **Given** "Gần đây" or a distance limit, **When** distances are compared, **Then** the closest branch of each place counts.
3. **Given** the map, **When** it opens, **Then** every branch with a position has its own pin, named after the place and the area.
4. **Given** "Mở Google Maps" on a place with branches, **When** it is tapped, **Then** the app asks which branch.
5. **Given** the backup places and the stop after the meal, **When** they are chosen, **Then** the closest branch counts and its link opens.

### Edge Cases

- A branch without area and link is not saved.
- The same link twice in one place is refused.
- Saving while a link is still being read waits for it.
- A branch without a link has no position: its row on the page of the place says so.

## Requirements *(mandatory)*

- **FR-001**: A place MUST have up to 20 branches besides its first address, each with an area, a Maps link or both.
- **FR-002**: Places saved before MUST stay as they are, with their address as the first one.
- **FR-003**: Status, ratings, tags, notes and history MUST belong to the place, not to a branch.
- **FR-004**: Search by area, distance, map, backups and the duplicate warning MUST consider every branch.
- **FR-005**: An app that does not know branches yet MUST be able to edit a place without losing them.

## Out of scope

- Which branch a meal was at. "Khu hay đi" in the history counts the first address.
- "Đang ở quán này" for a branch: it sets the position of the first address. Branches get theirs from their link.
- Joining places that were saved once per branch before this feature.
- "Dán link" and the shortcut still save a new place; a branch is added in the form.

## Success Criteria *(mandatory)*

- **SC-001**: A chain is one entry in the list, however many branches it has.
- **SC-002**: Adding a branch takes one tap and one paste.

## Assumptions

- The branches of a place are equally good; one that is not can be saved as its own place.
