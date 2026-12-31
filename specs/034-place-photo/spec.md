# Feature Specification: A Place's Own Photo

**Feature Branch**: `034-place-photo`

**Created**: 2026-12-29

**Status**: Draft

**Input**: User description: "Ý là giờ tao chọn một quán bấm sửa, rồi chỗ nào thêm hình."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Add a photo while editing a place (Priority: P1)

A partner opens a place, taps "Sửa" and adds a photo of it, also when they have never eaten there.

**Why this priority**: It is the feature. Before, a photo could only be added to a meal.

**Independent Test**: Edit a place without meals, add a photo: the list and the place's page show it.

**Acceptance Scenarios**:

1. **Given** a place, **When** a partner adds a photo on its edit page, **Then** it is saved at once and becomes the place's picture everywhere.
2. **Given** a place with a meal photo or a TikTok cover, **When** a partner adds its own photo, **Then** the own photo is shown instead, also after later meals.
3. **Given** a place with its own photo, **When** it is replaced, **Then** only the new one can be opened.
4. **Given** a place with its own photo, **When** it is removed after a confirmation, **Then** the picture is again the latest meal photo, otherwise the cover, otherwise none.

### Edge Cases

- Text typed in the form is not lost when a photo is added, replaced or removed.
- Sending fails: the photo stays on the page with "Thử lại" and "Bỏ".
- The place was removed meanwhile: the partner is told, nothing is saved.
- Offline: the buttons are disabled.

## Requirements *(mandatory)*

- **FR-001**: The edit page MUST let a partner add, replace and remove one photo of the place, and say where the shown picture comes from.
- **FR-002**: The photo MUST be saved when it is chosen, without the form's save button.
- **FR-003**: A place's picture MUST be its own photo, otherwise what FR-009 of feature 013 says.
- **FR-004**: Removing a place's own photo MUST NOT remove a meal photo or a cover, and MUST ask first.
- **FR-005**: The rules of features 009 and 033 on privacy, size, storage and limits MUST hold for it.
- **FR-006**: It MUST NOT appear among the photos of past meals.

## Out of scope

- Several photos per place (feature 040), and a photo while a new place is being added.

## Success Criteria *(mandatory)*

- **SC-001**: From a place's page, a photo is added with 3 taps, counting the choice of the photo.

## Assumptions

- A photo a partner chose says more about the place than the latest meal, so it wins.
