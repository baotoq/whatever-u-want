# Feature Specification: Photos in Their Own Storage

**Feature Branch**: `033-photo-storage`

**Created**: 2026-12-29

**Status**: Draft

**Input**: User description: "Có cách nào tối ưu hơn không?" and then "sang kho chứa riêng đi"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - New photos go to the storage for files (Priority: P1)

A partner adds a meal photo as before. It is kept in storage made for files, not in the database, so there is room for many more.

**Why this priority**: It is the feature.

**Independent Test**: Add a photo: it shows as before, and the storage has it while the database does not.

**Acceptance Scenarios**:

1. **Given** the storage is set up, **When** a photo is added, **Then** it is stored there and looks the same everywhere in the app.
2. **Given** a photo in the storage, **When** it is removed, replaced or goes with its meal, **Then** it no longer opens and is deleted from the storage.
3. **Given** the storage does not answer, **When** a photo is added, **Then** it is kept in the database and nobody sees an error.

### User Story 2 - Old photos move without getting lost (Priority: P1)

Photos added before this feature move by themselves.

**Why this priority**: They cannot be taken again.

**Independent Test**: Open a photo from before: it shows, and afterwards only the storage has it.

**Acceptance Scenarios**:

1. **Given** a photo in the database, **When** it is opened, **Then** it is copied to the storage, the copy is compared, and only then is it cleared from the database.
2. **Given** the copy fails or differs, **When** the photo is opened, **Then** it shows from the database and stays there.

### Edge Cases

- The storage is not set up yet, as on a laptop or before the owner turns it on: everything works as before.
- A photo is removed while it is being moved: its copy is deleted too.
- The storage fails while a photo is being deleted there: it no longer opens, and is deleted the next time a photo or meal changes.
- A preview of the app shares the storage of the real app: the preview only reads.
- The storage is nearly full: adding is refused with the message of feature 009.

## Requirements *(mandatory)*

- **FR-001**: New meal photos MUST be stored outside the database when the storage is set up.
- **FR-002**: A photo MUST NOT be cleared from the database before its copy has been read back and compared.
- **FR-003**: A failing or missing storage MUST NOT stop a photo from being added, or any other feature from working.
- **FR-004**: Every rule of feature 009 on privacy, size and removal MUST still hold. No photo may have a public address.
- **FR-005**: Photos in the storage may use at most 4 GB, below the free 5 GB; those in the database at most 750 MB, as before.
- **FR-006**: The feature MUST stay free and need no card.

## Out of scope

- The pictures of places taken from TikTok covers: at most 100 MB, they stay in the database.
- Sharper photos and several photos per meal. Both have room now.

## Success Criteria *(mandatory)*

- **SC-001**: At 160 KB a photo there is room for about 25,000, up from about 4,800.
- **SC-002**: 0 photos are lost in the move.

## Assumptions

- The owner creates the storage once, in the console of the database provider (quickstart).
