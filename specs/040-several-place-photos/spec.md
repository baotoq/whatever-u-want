# Feature Specification: Several Photos per Place, and the Camera

**Feature Branch**: `040-several-place-photos`

**Created**: 2026-12-31

**Status**: Draft

**Input**: User description: "cái chỗ edit á, tao muốn upload được nhiều hình" and then "Thêm một cái feature là mở camera ra chụp hình luôn, thay vì phải upload từ library."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Several photos of a place (Priority: P1)

On a place's edit page, a partner chooses several photos at once, or adds more later. The place's page shows all of them.

**Why this priority**: Feature 034 kept one photo, and adding another replaced it.

**Independent Test**: Choose three photos in one go: all three show on the edit page and on the place's page.

**Acceptance Scenarios**:

1. **Given** a place with or without photos, **When** several are chosen, **Then** each is saved at once and none that was there is replaced.
2. **Given** a place with several photos, **When** one is made the cover, **Then** it comes first and shows in the list, also after more are added.
3. **Given** a place with several photos, **When** one is deleted after a confirmation, **Then** the others stay. When the cover goes, the next one takes over.
4. **Given** a place with one photo from feature 034, **Then** it is still there and is the cover.

### User Story 2 - Straight to the camera (Priority: P1)

On a phone, a partner taps "Chụp ảnh" and the camera opens. "Chọn ảnh" still opens the library.

**Why this priority**: The photo is mostly taken at the table.

**Independent Test**: On a phone, tap "Chụp ảnh" on a meal and on a place's edit page: the camera opens and the photo is added.

**Acceptance Scenarios**:

1. **Given** a touch screen, **Then** "Chụp ảnh" stands next to "Chọn ảnh" everywhere a photo can be added or replaced: today's meal, the last meal, the history and a place's edit page.
2. **Given** a computer with a mouse, **Then** only "Chọn ảnh" is offered.

### Edge Cases

- Sending fails: the photos not sent yet stay on the page, with one "Thử lại" and one "Bỏ" for all of them.
- The answer gets lost although the photo was saved: trying again does not add it twice.
- The edit page is left while photos are being sent: they are still sent.
- More photos are chosen than fit: the first ones are taken and the partner is told the limit.
- One of the chosen files cannot be read: the others are added.

## Requirements *(mandatory)*

- **FR-001**: A place MUST hold up to 20 photos of its own. Meals keep one photo each.
- **FR-002**: Photos MUST be sent one at a time, in the order in which they were chosen.
- **FR-003**: The first photo MUST be the place's picture, as in FR-003 of feature 034. A partner MUST be able to choose which one that is.
- **FR-004**: The place's page MUST show all of them, and each MUST open in full size.
- **FR-005**: The camera MUST be offered next to the library, not instead of it.
- **FR-006**: FR-002 and FR-004 to FR-006 of feature 034 MUST hold for every photo.

## Out of scope

- Several photos per meal, sorting beyond the cover, and photos while a new place is being added.

## Success Criteria *(mandatory)*

- **SC-001**: Any number of photos up to the limit is added with one choice in the library.
- **SC-002**: A photo is taken with 2 taps in the app and the shutter.

## Assumptions

- 20 photos of about 160 KB leave room for more than 1,000 full places in the storage of feature 033.
