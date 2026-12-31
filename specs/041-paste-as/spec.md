# Feature Specification: A Pasted Link as a Shop or a Cinema

**Feature Branch**: `041-paste-as`

**Created**: 2026-12-31

**Status**: Draft

**Input**: User description: "Ok, làm tiếp cái dán link đi." This accepts the proposal that "Dán link" lets them choose a place to eat at, Shopping or a cinema.

Extends the card of feature 035. Until now every link pasted on the home screen became a place to eat at.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Say what the link is before saving (Priority: P1)

**Independent Test**: Paste a Maps link on the home screen, tap "Shopping" and save: it is on the shopping list and not on the list of places to eat at.

**Acceptance Scenarios**:

1. **Given** the card, **When** it opens, **Then** it offers "Quán ăn", "Shopping" and "Rạp phim", with "Quán ăn" chosen.
2. **Given** the card, **When** "Shopping" is tapped, **Then** it offers shopping tags, shows no dishes, and saves to the shopping corner.
3. **Given** the card, **When** "Rạp phim" is tapped, **Then** it offers what a cinema can be like, and saves to the cinemas.
4. **Given** something just saved, **When** the message shows, **Then** it says where it went, and "Hoàn tác" removes it.

### User Story 2 - A link saved before is recognised (Priority: P2)

**Independent Test**: Save a link as a cinema and paste it again: the card shows that cinema and leads to it.

**Acceptance Scenarios**:

1. **Given** a link saved as any of the three, **When** it is pasted again, **Then** what is saved is shown, and "Vẫn thêm" leads to the card.

### Edge Cases

- Switching between the three keeps the name and what was tapped for each.
- Saving fails: the card stays with everything in it.
- A cinema has no picture, so the video's cover is not kept for one.
- A cinema saved from a short Maps link is recognised by that same link only, because a cinema does not keep the place's ID.

## Requirements *(mandatory)*

- **FR-001**: The kind MUST be chosen before saving; it cannot be changed later (feature 038).
- **FR-002**: Food tags and dishes found in the link MUST NOT be saved with a shop or a cinema.
- **FR-003**: At most seven common shopping tags MUST be suggested, only ones that exist.
- **FR-004**: The shortcut of feature 018 keeps saving places to eat at, because it has no screen to ask on.

## Out of scope

- Guessing the kind from the link.

## Success Criteria *(mandatory)*

- **SC-001**: One tap more than for a place to eat at saves a link as a shop or a cinema.
