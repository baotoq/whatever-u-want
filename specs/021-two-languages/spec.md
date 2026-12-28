# Feature Specification: Two Languages

**Feature Branch**: `021-two-languages`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Làm version với i18n đi, có tiếng Anh và tiếng Việt."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Use the app in English or Vietnamese (Priority: P1)

A partner taps the language button in the header, or on the sign-in screen, and the whole app is in the other language.

**Why this priority**: It is the feature.

**Independent Test**: Switch to English, reload, and every screen is still in English; switch back and it is in Vietnamese.

**Acceptance Scenarios**:

1. **Given** a phone that never chose a language, **When** the app opens, **Then** it is in Vietnamese.
2. **Given** a language was chosen, **When** the app is reloaded, opened offline or signed out of, **Then** that language stays.
3. **Given** a form is half filled in, **When** the language is switched, **Then** what was typed stays.

### Edge Cases

- One partner uses English and the other Vietnamese: the choice is kept per phone.
- Names, dishes, areas, notes and tags are the couple's own words and are never translated.

## Requirements *(mandatory)*

- **FR-001**: Every text of the app's screens MUST exist in both languages; a missing one MUST fail the type check.
- **FR-002**: Dates, times and numbers MUST follow the chosen language, day before month in both.
- **FR-003**: The weekly calendar event MUST come in the chosen language.

## Out of scope

- The iPhone shortcut "Lưu quán" and the server's answers to it stay in Vietnamese: the shortcut is one signed file.
- The app's name and the name on the home screen stay "Ăn gì cũng được".

## Success Criteria *(mandatory)*

- **SC-001**: The language is one tap away on every screen.
- **SC-002**: No screen mixes the two languages, except for the couple's own words.

## Assumptions

- A phone that never chose stays in Vietnamese, whatever its own language is.
- Two languages are enough; a third one is not prepared for.
