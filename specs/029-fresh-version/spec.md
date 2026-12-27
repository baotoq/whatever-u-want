# Feature Specification: An Open App Gets New Versions

**Feature Branch**: `029-fresh-version`

**Created**: 2026-12-28

**Status**: Implemented on 2026-12-27 (#16). This spec was written afterwards and describes how the app works now.

**Input**: Problem report: a fault was still there on the phone after its fix had been live for more than ten minutes.

The app opens from what is stored on the phone, so that it works without a connection (feature 007). The price was that an installed app kept its
old version: while it stayed open nothing changed, and the first start after an update still showed the old one. The couple had to close and
open it twice, and could not know that.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The new version comes by itself (Priority: P1)

A new version went live while the app was in the background. A partner comes back to the app, opens a place, and is using the new version.

**Why this priority**: Without it a fix does not reach the couple, and they report the same fault again.

**Independent Test**: Open the app, put a new version live, come back to the app and change the page: the new version runs.

**Acceptance Scenarios**:

1. **Given** the app was left open and a new version is live, **When** a partner comes back to it, **Then** the app fetches the new version in the background.
2. **Given** the new version was fetched, **When** the partner goes to another page, **Then** that page is of the new version.

---

### User Story 2 - Never in the middle of something (Priority: P1)

A partner is filling in a form when a new version arrives. The form and everything typed stay as they are.

**Why this priority**: Losing what was typed is worse than an old version.

**Independent Test**: Type in a form, let a new version arrive: the text is still there. Leave the form: now the new version starts.

**Acceptance Scenarios**:

1. **Given** a form that is being filled in, **When** a new version arrives, **Then** nothing on the page changes until the partner leaves it.
2. **Given** no connection, **When** the partner changes the page, **Then** the app does not reload.

---

### Edge Cases

- The very first visit: the app stores itself for offline use and does not reload because of that.
- The app is never put away and stays on one page: it keeps its version until one of the two happens.
- Looking for a new version fails: the app goes on with the one it has and tries again next time.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST look for a new version each time it comes back to the screen.
- **FR-002**: A new version MUST start by itself on the next change of page, without a question.
- **FR-003**: It MUST NOT start while the partner stays on a page, and not without a connection.
- **FR-004**: Opening the app without a connection MUST work as before (feature 007).

## Success Criteria *(mandatory)*

- **SC-001**: An app left open runs a new version after coming back to it and one change of page, without closing it.
- **SC-002**: Nothing that was typed is lost because of a new version.

## Assumptions

- Reloading takes a moment and needs no explanation.
- A phone that runs a version from before this feature has to be closed and opened twice, one last time.
