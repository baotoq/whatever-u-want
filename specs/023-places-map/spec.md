# Feature Specification: Map of Saved Places

**Feature Branch**: `023-places-map`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Bản đồ quán đã lưu: nhìn là biết quán nào nằm đâu (kiểu Mapkeepr)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See where every place is (Priority: P1)

A partner taps "Bản đồ" on the home screen and sees all saved places on a map, taps one and opens it.

**Why this priority**: It is the feature.

**Independent Test**: Save places with Maps links, open the map, tap a pin, tap its card: the place opens.

**Acceptance Scenarios**:

1. **Given** saved places with a position, **When** the map opens, **Then** all of them are in view, with their names where there is room.
2. **Given** pins that would cover each other, **When** the map draws them, **Then** they are one pin with their number; tapping it zooms in, or
   lists them when they are at the same spot.
3. **Given** a pin is tapped, **When** its card shows, **Then** one tap on the card opens the place, and going back finds the map where it was.
4. **Given** the search or the filters of the list, **When** they are used on the map, **Then** only the matching places are on it.

### User Story 2 - Know what is not on the map (Priority: P1)

Places without a position are counted and listed under the map, with the ways feature 010 has to give them one.

**Why this priority**: A map that leaves places out without saying so is wrong.

**Independent Test**: Save one place with a Maps link and one without: the first is on the map, the second is listed below it.

**Acceptance Scenarios**:

1. **Given** places without a position, **When** the map opens, **Then** their number and names are below it.
2. **Given** one of them gets a position, **When** the page shows it, **Then** it is on the map and no longer in the list below.

### Edge Cases

- An estimated position (from the place ID in a link) has a dashed pin, and its card says the position is approximate.
- No place has a position: the page says so instead of showing an empty map.
- The map service is down or the phone cannot draw it: the page says so, offers to retry and still lists the places without a position.
- No connection: the page says it needs one. The list and "Gần đây" still work offline.

## Requirements *(mandatory)*

- **FR-001**: Places without a position MUST be listed, never dropped silently.
- **FR-002**: Approximate positions MUST look different from exact ones.
- **FR-003**: The map MUST cost nothing and need no key, and MUST credit its sources.
- **FR-004**: No name or other data of a place MUST be sent to the map service. It sees the phone's address and the area being viewed.

## Out of scope

- The phone's own position on the map: "Gần đây" answers what is close, and showing it here would tell the map service where the phone is.

## Success Criteria *(mandatory)*

- **SC-001**: From the home screen, one tap shows where every place with a position is.
- **SC-002**: Every saved place is either on the map or in the list below it.
- **SC-003**: The feature costs nothing per month.

## Assumptions

- An estimated position is good enough to see the neighbourhood.
- The map needs a connection; storing it on the phone is not worth the space.
