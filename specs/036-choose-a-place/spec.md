# Feature Specification: Choosing a Place Yourself

**Feature Branch**: `036-choose-a-place`

**Created**: 2026-12-31

**Status**: Draft

**Input**: User description: "Ê, ví dụ như hôm nay tao muốn ăn một cái quán cụ thể nào đó thì tao chưa có chỗ chọn."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Eat at a place already in mind (Priority: P1)

A partner knows where they want to eat today. They tap "Chọn quán" on the home screen, find the place, open it and lock it in.

**Why this priority**: It is the feature. Before, only a place the app had drawn, or one in "Nhớ quán cũ", could be locked in.

**Independent Test**: Save a place, find it with "Chọn quán", lock it in on its page: the home screen shows it as today's meal.

**Acceptance Scenarios**:

1. **Given** the home screen, **When** a partner taps "Chọn quán", **Then** the search box over the list has the focus and is in view.
2. **Given** a place's page and no date planned for a later day, **When** a partner taps "Chốt quán này", **Then** it is today's meal for both.
3. **Given** a date planned for a later day, **When** a partner opens a place, **Then** they can lock it in for that day or tap "Ăn hôm nay".
4. **Given** today's place, **When** its page is opened, **Then** it says "Đã chốt hôm nay" and cannot be locked in twice.

### Edge Cases

- A rejected or removed place cannot be locked in, and its page has no such button.
- The place was rejected or removed meanwhile: the partner is told, nothing is locked in.
- Another place is already locked in today: the new one becomes today's meal, as when picking again in "Hôm nay ăn gì?".
- Offline: the button is disabled.

## Requirements *(mandatory)*

- **FR-001**: The home screen MUST have a button that leads to searching the saved places.
- **FR-002**: The page of a place that is neither rejected nor removed MUST let either partner lock it in, with the choices of day of feature 016.
- **FR-003**: Locking in from there MUST have the same effect as from the picker.

## Out of scope

- Locking in directly from the list, choosing a branch, and saving a new place on the way.

## Success Criteria *(mandatory)*

- **SC-001**: From the home screen, a known place is locked in with 3 taps and typing part of its name.
