# Feature Specification: Paste to Save

**Feature Branch**: `013-paste-to-save`

**Created**: 2026-12-23

**Status**: Draft. Since [feature 035](../035-review-before-save/spec.md) a pasted link is reviewed first and saved with "Lưu quán".

**Input**: User description: "Bỏ share từ app khác (Android) đi, xong làm Dán là lưu: copy link TikTok hoặc Google Maps, điền hết,
có hình càng tốt."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Copy a link, tap once, saved (Priority: P1)

A partner copies a link in TikTok or Google Maps, opens the app and taps "Dán link". The place is saved with everything the link
gives: name, area, dishes, tags, note and position. A card shows what was saved, with "Hoàn tác".

**Why this priority**: It is the feature; it works on every phone, unlike sharing.

**Independent Test**: Copy a Maps link, tap "Dán link": the place is in the list with its name and district, without a form.

**Acceptance Scenarios**:

1. **Given** a copied Maps link, **When** a partner taps "Dán link", **Then** the place is saved with name, area and position, and
   with tags and dishes its name contains ("Lẩu Bò Cô Ba" → "lẩu").
2. **Given** a copied TikTok link, **When** a partner taps "Dán link", **Then** the place is saved with what feature 008 finds and
   the caption with the link in the note.
3. **Given** the saved card, **When** the partner taps "Hoàn tác", **Then** the place is gone from the list.
4. **Given** the video does not name the place, **When** it is saved, **Then** it gets a provisional name from the caption, and
   the card offers to correct it on the spot; ignoring that is fine.
5. **Given** the phone does not let the app read the clipboard, or it has no link, **When** the partner taps the button, **Then**
   a field opens to paste into.

---

### User Story 2 - With a picture (Priority: P2)

Places show a picture in the list, on the home card and in the detail view: the couple's own latest meal photo, otherwise the
cover of the TikTok video.

**Why this priority**: Pictures make a place easy to recognise. Saving works without them.

**Independent Test**: Save a TikTok video: its cover shows on the card. Add a meal photo to that place: the photo takes over.

**Acceptance Scenarios**:

1. **Given** a TikTok link, **When** the place is saved, **Then** the video's cover is stored and shown.
2. **Given** the cover cannot be loaded, **When** the place is saved, **Then** it is saved without a picture.
3. **Given** a place from Maps, **When** it is saved, **Then** it has no picture until the first meal photo.

---

### User Story 3 - Already there (Priority: P2)

Pasting a link to a place or video already saved does not save it again. The app shows the existing one, with who blacklisted it
and why if so, and offers "Vẫn lưu".

**Why this priority**: Without a form in between, saving twice would happen easily.

**Independent Test**: Paste the same link twice; the list has one place and the second time shows it.

**Acceptance Scenarios**:

1. **Given** a saved place, **When** its link is pasted again, **Then** nothing is saved and the existing place is shown.
2. **Given** that message, **When** the partner taps "Vẫn lưu", **Then** a second place is saved.

---

### Edge Cases

- The link cannot be read: nothing is saved; the app says so and offers to try again or to add by hand.
- The link is not one place or one video: the same.
- Two taps: one place.
- No connection: the button is disabled.
- The copied text has other words around the link: the first Maps or TikTok link is used, Maps first.
- The provisional name is longer than allowed or only hashtags: it is shortened, or "Quán từ TikTok".

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The home screen MUST offer "Dán link", which reads the clipboard only when tapped and saves without a form.
- **FR-002**: When the clipboard cannot be read or has no usable link, a field for pasting MUST open.
- **FR-003**: Everything features 003, 008 and 010 find in a link MUST be saved. For Maps links, tags and dishes MUST also be
  taken from the place's name with the rules of feature 008. Only existing tags may be used.
- **FR-004**: A place without a known name MUST get a provisional one from the caption, and the partner MUST be told and be able to
  correct it in the same card.
- **FR-005**: The card MUST offer undo, which removes the place as in feature 001.
- **FR-006**: A place or video already saved MUST NOT be saved again without "Vẫn lưu".
- **FR-007**: When a link cannot be read, nothing MUST be saved.
- **FR-008**: The TikTok cover MUST be stored by the app, because its address expires. It MUST be checked and re-encoded like meal
  photos, fetched only from TikTok, and never delay saving by more than 3 seconds or make it fail.
- **FR-009**: A place's picture MUST be its latest meal photo, otherwise its cover, otherwise none (its own photo comes first since
  feature 034). Pictures MUST open only for
  signed-in partners.
- **FR-010**: No picture MUST be taken from Google, because no free and permitted source gives one.
- **FR-011**: The limits and privacy rules of features 003 and 008 for reading links MUST apply.
- **FR-012**: Sharing from other apps (feature 006) MUST be removed completely.

### Key Entities

- **Place picture**: the stored cover of one place, large and small.
- **Place**: as in feature 001; shows at most one picture.

## Success Criteria *(mandatory)*

- **SC-001**: From the home screen, a copied link is saved with at most 2 taps (one of them the phone's own "Dán").
- **SC-002**: 95% of links are saved or refused within 8 seconds.
- **SC-003**: Of 10 TikTok food videos, at least 9 are saved with a picture.
- **SC-004**: The feature costs nothing per month.

## Assumptions

- The owner asked to drop Android sharing; that code and its tests are deleted, the specification stays as history.
- Of 20 videos tried for feature 008, 3 gave a name, so provisional names are common.
- The cover is kept for the couple's private use only.
- Places saved earlier get no cover; their meal photos do show.
- The interface is in Vietnamese.
