# Feature Specification: Share From Other Apps

**Feature Branch**: `006-share-target`

**Created**: 2026-12-20

**Status**: Removed on 2026-12-23 at the owner's request; replaced by [013 paste to save](../013-paste-to-save/spec.md)

**Input**: User description: "Share từ app khác vào: bấm Share trên TikTok, Instagram hay Maps thì
mở thẳng form 'Thêm quán', link điền sẵn. Dùng Web Share Target, chỉ chạy trên Android, iPhone
không hỗ trợ."

## Clarifications

### Session 2026-12-20

- Q: A share sent with `GET` puts the shared text in the request URL, which the hosting
  platform's request log may keep (FR-015). Accept it, or wait for the service worker of feature
  007? → A: Wait for feature 007. The share is sent with `POST` and answered by the app's service
  worker on the device, so the shared content never reaches the server. Feature 006 is built after
  feature 007.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Share a place from Google Maps (Priority: P1)

A partner finds a place in Google Maps on their Android phone, taps Share and picks this app from
the share menu. The app opens straight on "Thêm quán" with the Maps link already in the Maps link
field and the place name already in the name field. The partner adds a tag or two and taps save.

**Why this priority**: Maps is where most places the couple wants to try are found, and it is the
one source that carries both a name and a location. With only this story, saving a place no
longer means copying a link, switching apps and pasting.

**Independent Test**: On an Android phone with the app installed to the home screen and signed
in, share 5 places from Google Maps. Each time, "Thêm quán" opens with the Maps link and the name
filled in; saving each one adds it to the list, and closing the form without saving adds nothing.

**Acceptance Scenarios**:

1. **Given** the app is installed to the home screen of an Android phone, **When** a partner taps
   Share on a link in another app, **Then** the app is offered in the share menu.
2. **Given** a signed-in partner shares a place from Google Maps, **When** the app opens, **Then**
   "Thêm quán" is shown with the Maps link in the Maps link field and the text that came before
   the link in the name field.
3. **Given** the prefilled form, **When** the partner edits any field and taps save, **Then** the
   place is saved exactly as shown in the form, under the same rules as a place added by hand.
4. **Given** the prefilled form, **When** the partner cancels or leaves the form, **Then** no place
   is saved.
5. **Given** the shared name matches an existing place, **When** the partner taps save, **Then** the
   same duplicate warning as feature 001 is shown and the partner can still save.

---

### User Story 2 - Share a TikTok, Instagram or Facebook post (Priority: P1)

A partner watches a food video on TikTok, Instagram or Facebook and shares it to the app. The app
opens "Thêm quán" with the post's link and caption in the note, so the partner can type the
place's name and keep the post to look at later.

**Why this priority**: Most "we should go there" moments happen on social media. Keeping the
link to the post is the whole point: the name and area are often only in the video, and the
partner fills them in while they still remember.

**Independent Test**: Share one post each from TikTok, Instagram and Facebook. Each time the form
opens with the link in the note, the Maps link field empty and the name field empty; type a name,
save, and confirm the note on the saved place contains the link and it opens the post.

**Acceptance Scenarios**:

1. **Given** a signed-in partner shares a link that is not a Google Maps link, **When** the app
   opens, **Then** "Thêm quán" is shown with the link in the note, and the Maps link field and the
   name field are empty.
2. **Given** the shared content also has text (a caption or title), **When** the form opens,
   **Then** the note holds the text followed by the link.
3. **Given** the form opened from a share with an empty name, **When** the partner taps save,
   **Then** the form asks for a name, as when adding a place by hand, and keeps everything else.
4. **Given** a saved place whose note holds a shared link, **When** a partner opens the place,
   **Then** tapping the link opens the post.

---

### User Story 3 - Share before signing in (Priority: P2)

A partner whose sign-in has expired, or who signed out, shares a link to the app. The app asks
for the passcode first and, once signed in, opens "Thêm quán" with the shared content filled in,
as if they had been signed in all along.

**Why this priority**: Sign-in lasts 30 days, so this is rare, but losing the shared link at the
sign-in screen would make the partner redo the share in the other app and lose trust in the
feature.

**Independent Test**: Sign out, share a Maps place to the app, enter the passcode, and confirm
"Thêm quán" opens with the same link and name as when signed in.

**Acceptance Scenarios**:

1. **Given** a partner who is not signed in, **When** they share a link to the app, **Then** they
   see the sign-in screen and no place data.
2. **Given** the sign-in screen reached from a share, **When** the partner signs in, **Then** they
   land on "Thêm quán" with the shared content filled in.
3. **Given** a wrong passcode or a sign-in lockout, **When** the partner signs in successfully
   later on the same device within 24 hours, **Then** the shared content is still filled in.
4. **Given** the shared content waiting for sign-in, **When** the partner leaves the sign-in
   screen without signing in for more than 24 hours, **Then** the shared content is discarded and
   nothing is saved.

---

### Edge Cases

- The shared content has no link at all (for example plain text copied from a chat): the form
  opens with the text in the note and the name field empty, and says no link was found.
- The shared content has several links: the first Google Maps link goes to the Maps link field;
  every other link stays in the note.
- The shared text is very long (a long caption full of hashtags): the note is shortened to fit
  the 1,000-character note limit from feature 001, the link is always kept whole, and the form
  says the text was shortened before saving. A name taken from the shared text is shortened to
  120 characters the same way.
- The text before a Maps link is not a usable name (empty, only emoji or only a link): the name
  field is left empty.
- An unsaved "Thêm quán" form with typed content is already open when a new share arrives: the
  app asks whether to replace it with the shared content; choosing no keeps the typed content.
- A partner shares something with images and text: the text and links are used, the images are
  ignored. Sharing only an image does not offer this app.
- The phone has no connection when the share arrives: the form still opens with the shared
  content once the app is loaded, and saving follows the connection-loss rule of feature 001
  (never half-saved, typed content not lost).
- The app is only open in a browser tab and not installed: it does not appear in the share menu.
- An iPhone: the app never appears in the share menu and nothing changes for that partner; they
  keep adding places by pasting links.

## Requirements *(mandatory)*

### Functional Requirements

**Receiving a share**

- **FR-001**: Once installed to the home screen of an Android phone, the app MUST appear in the
  phone's share menu for shared links and text.
- **FR-002**: Choosing the app in the share menu MUST open "Thêm quán" directly, with no
  intermediate screen for a signed-in partner.
- **FR-003**: The app MUST accept shared text and links only. Shared images and files are not
  accepted.

**Filling the form**

- **FR-004**: The first shared link recognised as a Google Maps link MUST be put in the Maps link
  field, unchanged.
- **FR-005**: When a Google Maps link is shared, the text before it MUST be put in the name field,
  trimmed of surrounding spaces and line breaks, unless it is empty or contains no letters or
  digits.
- **FR-006**: Every shared link that is not put in the Maps link field, and any shared text not
  used as the name, MUST be put in the note, text first and links after it.
- **FR-007**: Shared content MUST be shortened to fit the field limits of feature 001 (name 120,
  note 1,000 characters). Links MUST NOT be cut; text is shortened first. The form MUST show that
  content was shortened.
- **FR-008**: When the shared content contains no link, the form MUST say so and put the text in
  the note.
- **FR-009**: When feature 003 is present, a Maps link put in the Maps link field MUST trigger the
  same automatic filling and duplicate warning as a link pasted by the partner. Without feature
  003, the form MUST still open with the shared content filled in.

**Saving**

- **FR-010**: Nothing MUST be saved until the partner taps save on the form. Cancelling or leaving
  the form MUST save nothing.
- **FR-011**: A place saved from a share MUST follow every rule of a place added by hand in feature
  001: validation, duplicate warning, status "want to try", and recording which partner added it
  and when.
- **FR-012**: When an unsaved "Thêm quán" form holds typed content and a new share arrives, the app
  MUST ask before replacing it.

**Access and privacy**

- **FR-013**: A share received while the partner is not signed in MUST show the sign-in screen
  first and MUST NOT reveal any place data.
- **FR-014**: Shared content waiting for sign-in MUST be kept only on that device, for at most 24
  hours, and MUST be used to fill "Thêm quán" right after a successful sign-in.
- **FR-015**: Shared content MUST NOT be stored anywhere other than the device until the partner
  saves the place, and MUST NOT appear in logs.

### Key Entities

- **Shared content**: what another app hands over on a share: optional title, optional text and
  optional link. Lives only on the device until it fills "Thêm quán" or is discarded; never
  stored on its own.
- **Place**: as defined in feature 001; this feature only prefills the name, Maps link and note
  of a new place. Feature 003 may fill more fields from the Maps link.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From tapping the app in the share menu to seeing the prefilled "Thêm quán" takes
  under 3 seconds for a signed-in partner.
- **SC-002**: Saving a place shared from Google Maps with one tag takes under 15 seconds, half the
  30 seconds allowed for a place added by hand in feature 001.
- **SC-003**: In a test set of 20 shares (Google Maps, TikTok, Instagram, Facebook, plain text),
  100% of links land in the field defined above and 0 links are cut.
- **SC-004**: 0 places are created by a share without the partner tapping save.
- **SC-005**: In the first month after release, at least half of the places added from an Android
  phone come from a share.
- **SC-006**: Running the feature costs nothing per month.

## Assumptions

- The feature uses the platform's share target capability for installed web apps, which Android
  supports and iPhone does not. iPhone users get nothing new, and no workaround (shortcuts,
  clipboard reading, a companion app) is in scope.
- The app appears in the share menu only after it is installed to the home screen. Prompting or
  teaching partners to install it is out of scope; installability already exists from feature 001.
- Feature 001 has only one link field, the Maps link. Non-Maps links go to the note so the Maps
  link field stays free for the place's location; the note's links open when tapped, as plain
  links do in feature 001.
- Google Maps puts the place name before the link in its share text, so that text is used as the
  name. Social apps put a caption or nothing before the link, so their text is kept in the note
  and the name is left for the partner to type.
- A link counts as a Google Maps link by the same rule feature 001 (and feature 003 where present)
  uses for the Maps link field.
- Links are kept exactly as shared, including any tracking parameters; cleaning them is out of
  scope.
- When feature 003 is present and the name was already filled from the shared text, feature 003's
  own rules decide whether its name replaces it. This feature only hands over the link.
- Shared content waits for sign-in for 24 hours on that device; the number can be tuned later.
- Sharing images, screenshots or videos, reading text from images, and filling dishes, area,
  price or tags from a social post are out of scope.
- Sharing to the app for anything other than adding a place (for example adding a note to an
  existing place) is out of scope.
- The interface is in Vietnamese.
