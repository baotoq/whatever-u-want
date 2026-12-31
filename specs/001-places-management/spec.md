# Feature Specification: Places Management

**Feature Branch**: `001-places-management`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Quản lý quán: CRUD + tag + trạng thái. A shared list of places the
couple can eat at: name, dishes, area, price, Google Maps link, notes; tags such as spicy, hotpot,
Japanese, cheap, date-night; status want-to-try / been-there / blacklist. Only the two partners
can access it."

## Clarifications

### Session 2026-12-20

- Q: When one partner blacklists a place, is it hidden for both or does each partner keep their
  own blacklist? → A: Blacklist is one shared status; either partner can blacklist or restore, and
  the record keeps who blacklisted it and why.
- Q: When a place is removed, can it be recovered, or is it gone at once? → A: It stays in a
  "recently removed" view for 30 days and can be restored; after that it is hidden from the app
  and no longer restorable there, but its data is kept, not destroyed.
- Q: How should price levels be split for filtering? → A: Four bands per person: under 100k,
  100–200k, 200–500k, over 500k VND.
- Q: Should a place's area be free text or picked from a fixed list of districts? → A: Free text
  with suggestions from areas already used; filtering treats case and diacritic variants as the
  same area. Detecting the area automatically from the Maps link is deferred to a later phase.
- Q: Can sign-in be just a passcode, without choosing a name first? → A: Yes. Each partner has
  their own passcode and the passcode identifies who signs in. Failed attempts can no longer be
  tied to a partner, so the lockout is shared: 5 wrong passcodes in 15 minutes lock sign-in for
  the whole app for 15 minutes.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Only the two of us get in (Priority: P1)

Each partner signs in to the app on their own phone. Nobody else can see or change the list.
Once signed in, a partner stays signed in on that device and does not have to log in every time
they open the app.

**Why this priority**: The list is the couple's private history (Constitution VI). Without access
control, nothing else can be safely deployed.

**Independent Test**: Deploy with no places at all. Each partner can sign in and see an empty
list; a third person cannot get past the sign-in screen.

**Acceptance Scenarios**:

1. **Given** a partner who is not signed in, **When** they open the app, **Then** they see the
   sign-in screen and no place data.
2. **Given** one of the two partners, **When** they enter their own passcode, **Then** they land on
   the places list and the app shows who is signed in.
3. **Given** someone who does not know a partner's passcode, **When** they try to sign in, **Then**
   access is refused and no place data is shown.
4. **Given** 5 wrong passcodes within 15 minutes, **When** a 6th attempt is made, **Then** sign-in is
   blocked for everyone for 15 minutes, even with a right passcode.
5. **Given** a signed-in partner, **When** they reopen the app on the same device within 30 days,
   **Then** they are still signed in.
6. **Given** a signed-in partner, **When** they sign out, **Then** the device returns to the
   sign-in screen.

---

### User Story 2 - Save a place we want to try (Priority: P1)

A partner sees a place on social media or walks past it and saves it in a few seconds: a name,
optionally a Google Maps link, the dishes, the area, a price level, tags and a note. It appears on
the shared list for both partners as "want to try".

**Why this priority**: The list is useless until it has places in it; capture has to be faster
than "I'll remember it later".

**Independent Test**: Sign in, add a place with only a name, add another with every field, and
confirm both appear for the other partner.

**Acceptance Scenarios**:

1. **Given** a signed-in partner, **When** they save a place with only a name, **Then** the place is
   created with status "want to try" and appears at the top of the list.
2. **Given** a signed-in partner, **When** they save a place with name, Maps link, dishes, area,
   price level, tags and note, **Then** every field is shown on the place's detail view.
3. **Given** a place was added by partner A, **When** partner B opens the list, **Then** partner B
   sees it and sees that partner A added it.
4. **Given** a partner enters a Maps link, **When** they open the place later, **Then** tapping the
   link opens the location in Google Maps.
5. **Given** a partner types a name already used by another place (ignoring case and
   surrounding spaces), **When** they save, **Then** they are warned about the likely duplicate and
   can still choose to save it.

---

### User Story 3 - Browse and filter the list (Priority: P2)

When it is time to eat, a partner opens the list and narrows it down: by status, by one or more
tags, by area, by price level, or by searching the name or dishes.

**Why this priority**: Filtering is what turns a long list into a short set of options both
partners can agree on; the "Hôm nay ăn gì?" picker in a later feature builds on it.

**Independent Test**: With a seeded list of 30 places, apply each filter alone and in
combination and confirm only matching places remain.

**Acceptance Scenarios**:

1. **Given** places with different statuses, **When** a partner filters by "want to try",
   **Then** only places with that status are shown.
2. **Given** places tagged "cay" and "lẩu", **When** a partner selects both tags, **Then** only places
   carrying both tags are shown.
3. **Given** a search text "phở", **When** a partner searches, **Then** places whose name or dishes
   contain "phở" are shown, matching regardless of case and Vietnamese diacritics ("pho" also
   matches "phở").
4. **Given** filters that match nothing, **When** they are applied, **Then** the app says no place
   matches and offers to clear the filters.
5. **Given** no filter is applied, **When** the list opens, **Then** blacklisted places are hidden by
   default and can be shown with one action.

---

### User Story 4 - Update status, edit and remove (Priority: P2)

After eating somewhere, a partner marks the place "been there". When a place disappoints, either
partner can blacklist it and say why. Details can be corrected, and a place added by mistake can
be removed.

**Why this priority**: Status keeps the list honest; without it, the same rejected places keep
coming back.

**Independent Test**: Take one place through want to try → been there → blacklist, edit its
fields, then remove it, checking the other partner sees each change.

**Acceptance Scenarios**:

1. **Given** a place in "want to try", **When** a partner marks it "been there", **Then** its status
   changes for both partners.
2. **Given** any place, **When** a partner blacklists it, **Then** they can enter an optional reason,
   and the place shows who blacklisted it, when, and why.
3. **Given** a blacklisted place, **When** either partner restores it, **Then** it returns to the
   status it had before being blacklisted.
4. **Given** a place, **When** a partner edits any field, **Then** the change is visible to the
   other partner on their next view of the list.
5. **Given** a place, **When** a partner removes it and confirms, **Then** it disappears from the
   list for both partners; it can be restored from a "recently removed" view for 30 days, after
   which it no longer appears anywhere in the app.

---

### User Story 5 - Manage tags (Priority: P3)

Partners pick tags from the ones already used, or create a new tag while editing a place. Tags
can be renamed or deleted from a tag list.

**Why this priority**: A starter set of tags covers most cases; managing them is a convenience.

**Independent Test**: Create a tag while saving a place, rename it, and confirm the place shows
the new name; delete it and confirm it is removed from every place.

**Acceptance Scenarios**:

1. **Given** a partner editing a place, **When** they type a tag that does not exist, **Then** it is
   created and attached in one step.
2. **Given** an existing tag, **When** a partner renames it, **Then** every place carrying it shows
   the new name.
3. **Given** a tag in use, **When** a partner deletes it, **Then** they are told how many places use
   it, and after confirming it is removed from those places.
4. **Given** a new installation, **When** the list is first opened, **Then** a starter set of tags
   is available: cay, lẩu, nướng, nhật, hàn, việt, chay, cà phê, rẻ, hẹn hò;
   and, since 2026-12-27, thái, trung hoa, món âu, hải sản, buffet, ăn vặt, đồ ngọt, trà sữa, nhậu, ăn sáng, ăn khuya,
   view đẹp, yên tĩnh, máy lạnh, ngoài trời, vỉa hè, sang trọng, gia đình, nhóm đông, dễ đậu xe;
   and, since 2026-12-31, cơm, món nước, mì cay, bánh mì, gà rán, pizza, ốc, healthy.

### Edge Cases

- Both partners edit the same place at nearly the same time: the later save wins, and the
  partner whose change was overwritten is not left with a broken view.
- A partner pastes a link that is not a Google Maps link: it is saved as a plain link and still
  opens, with no Maps-specific behaviour.
- A note or reason contains emoji or very long text: notes are limited to 1,000 characters and
  names to 120; the limit is shown before saving.
- The list grows to several hundred places: browsing and filtering stay responsive.
- A partner loses connection while saving: the save either completes or clearly fails; it is
  never half-saved, and the typed content is not lost.
- Renaming a tag to a name that already exists: the two tags are merged after confirmation.
- A removed place is past the 30-day recovery window: it disappears from "recently removed" and
  cannot be restored from the app, but its data, including its blacklist history, is retained.
- A partner adds a new place with the same name as a place removed more than 30 days ago: no
  duplicate warning is shown for the hidden place.

## Requirements *(mandatory)*

### Functional Requirements

**Access**

- **FR-001**: The system MUST allow access to place data only to the two partners configured for
  the deployment; every other visitor sees only the sign-in screen.
- **FR-002**: Partners MUST sign in by entering only their personal passcode; the passcode alone
  identifies the partner. Each partner has a separate passcode of at least 6 characters, set when
  the app is deployed, and the two passcodes MUST differ.
- **FR-002a**: Passcodes MUST never be stored or logged in readable form.
- **FR-002b**: After 5 failed sign-in attempts within 15 minutes, sign-in MUST be blocked for the
  whole app for 15 minutes, and the screen MUST say when it can be tried again.
- **FR-002c**: The sign-in screen and any unauthenticated endpoint MUST NOT reveal the partners'
  names.
- **FR-003**: A sign-in MUST stay valid on a device for 30 days of inactivity and MUST be revocable
  by signing out.
- **FR-004**: The system MUST show which partner is signed in.

**Places**

- **FR-005**: Partners MUST be able to create a place with a required name (1–120 characters) and
  optional dishes, area, price level, Maps link, tags and note (up to 1,000 characters).
- **FR-006**: Price level MUST be one of four bands: under 100k, 100–200k, 200–500k, over 500k VND
  per person.
- **FR-007**: New places MUST start in status "want to try".
- **FR-008**: The system MUST record which partner created a place and when, and which partner last
  changed it and when.
- **FR-009**: The system MUST warn on a likely duplicate name (case- and space-insensitive) without
  blocking the save.
- **FR-010**: Partners MUST be able to edit every field of a place.
- **FR-011**: Removing a place MUST require confirmation. A removed place MUST be listed in a
  "recently removed" view and restorable for 30 days; after 30 days it MUST be hidden from every
  view and not restorable in the app, while its data is retained rather than destroyed.

**Status**

- **FR-012**: Every place MUST have exactly one status: want to try, been there, or blacklisted.
- **FR-013**: Blacklisting MUST record the partner, the time and an optional reason (up to 500
  characters); restoring MUST return the place to its previous status.
- **FR-014**: Either partner MUST be able to change the status of any place, including
  blacklisting and restoring a place the other partner blacklisted. Blacklist is a single status
  shared by both partners, not a per-partner list.

**Tags**

- **FR-015**: A place MAY carry any number of tags; a tag name is 1–30 characters and unique
  regardless of case.
- **FR-016**: Partners MUST be able to create, rename, merge-by-rename and delete tags.
- **FR-017**: The system MUST provide the starter tag set listed in User Story 5.

**Browsing**

- **FR-018**: Partners MUST be able to filter by status, by tags (all selected tags must match), by
  area and by price level, and combine these filters. Area filtering MUST treat values that differ
  only in case, surrounding spaces or Vietnamese diacritics as the same area.
- **FR-018a**: While typing an area, the system MUST suggest areas already used on other places.
- **FR-019**: Partners MUST be able to search name and dishes, ignoring case and Vietnamese
  diacritics.
- **FR-020**: Blacklisted places MUST be hidden from the default list and shown on request.
- **FR-021**: The default list order MUST be most recently added first.
- **FR-022**: Changes made by one partner MUST be visible to the other on their next load or
  refresh of the list; live push updates are not required.

**Usability**

- **FR-023**: All screens MUST be usable one-handed on a phone and be installable to the home
  screen.

### Key Entities

- **Partner**: one of the two people allowed to use the app; has a display name and a protected
  passcode.
- **Sign-in lock**: a single shared record of recent failed sign-in attempts and, when locked,
  until when.
- **Place**: somewhere the couple might eat; name, dishes, area, price level, Maps link, note,
  status, who added it and when, who last changed it and when, removal time if removed.
- **Blacklist record**: who blacklisted a place, when, why, and the status it had before; belongs
  to one place.
- **Tag**: a short label such as "cay" or "hẹn hò"; many places carry many tags.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A partner can save a new place with name, tags and a Maps link in under 30 seconds
  on a phone.
- **SC-002**: Opening the app and seeing the list takes under 2 seconds for a signed-in partner on
  a typical mobile connection.
- **SC-003**: Applying or changing a filter on a list of 500 places shows results in under 1
  second.
- **SC-004**: In the first month, the couple saves at least 20 places and both partners add at
  least 5 each.
- **SC-005**: 100% of attempts by anyone other than the two partners to view or change data are
  refused.
- **SC-006**: Running the app costs nothing per month.

## Assumptions

- The app serves exactly one couple; the two partners are configured at deployment time, not by
  self-registration (Constitution I).
- Both partners have the same permissions; there is no admin role.
- Passcodes are set by the owner at deployment; changing or resetting a passcode from inside the
  app is out of scope for this feature.
- Ratings, per-partner scores and post-visit comments belong to a later feature; this feature
  only records status and blacklist reasons.
- The "Hôm nay ăn gì?" picker belongs to a later feature and will build on the filters defined
  here.
- Place location is entered as a pasted Google Maps link plus a free-text area; no map search or
  autocomplete is offered (Constitution IV).
- Area is free text with suggestions from previously used areas; there is no fixed list of
  districts. Detecting the area automatically from the Maps link (coordinates plus free reverse
  geocoding) is out of scope for this feature and planned for a later phase.
- The interface is in Vietnamese.
- Photos of places are out of scope for this feature.
- Offline use is out of scope; the app needs a connection to load and save.
