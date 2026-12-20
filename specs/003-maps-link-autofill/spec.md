# Feature Specification: Fill a Place From a Google Maps Link

**Feature Branch**: `003-maps-link-autofill`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Dán link Google Maps là tự điền: dán link maps.app.goo.gl thì server
mở link và tự lấy tên quán, khu vực. Spec 001 để việc này là phase sau. Lưu quán nhanh hơn nhiều,
mà nhanh là chuyện quyết định hai người có chịu nhập quán hay không."

## Clarifications

### Session 2026-12-20

- Q: Since July 2025 Vietnam has no district level and free maps return only the new wards (for
  example "Phường Sài Gòn" instead of "Quận 1"). Which area should the fill-in use? → A: The
  district as it was before the reform ("Quận 1", "Bình Thạnh", "Quận 2"), because that is how the
  couple talks about places and it keeps the area filter coarse enough to be useful.
- Q: Which cities should the area be filled in for? → A: Ho Chi Minh City and Đà Lạt. Elsewhere the
  area stays empty and the name is still filled in.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Paste a link, the place fills itself in (Priority: P1)

A partner finds a place in Google Maps, taps Share, copies the link and pastes it into the Maps
link field of "Thêm quán". A moment later the name and the area are filled in. The partner checks
them, adds tags if they like, and saves.

**Why this priority**: Typing a name with Vietnamese diacritics and guessing the district on a
phone is the slow part of adding a place. If adding takes too long, the couple stops adding
places and the list, and the picker built on it, stops being useful.

**Independent Test**: Paste the share links of 5 known restaurants into an empty add form; each
time the name and the district are filled in correctly within 5 seconds, and the place saves with
the link.

**Acceptance Scenarios**:

1. **Given** the add form with an empty name and area, **When** a partner pastes a Google Maps
   share link of a restaurant, **Then** the name and the area are filled in from the link within
   5 seconds.
2. **Given** the partner has already typed a name, **When** they paste a link, **Then** only the
   empty area is filled in and the typed name is kept.
3. **Given** fields were filled from a link, **When** the partner edits them before saving, **Then**
   their edits are what is saved.
4. **Given** the link's area matches an area already used on another place, ignoring case and
   diacritics, **When** the area is filled in, **Then** the existing spelling is used.
5. **Given** the lookup fails, **When** the partner looks at the form, **Then** a short message says
   the link could not be read, the fields stay as they were, and the place can still be saved
   with the link.
6. **Given** the partner pastes the whole share text (place name plus link), **When** the text lands
   in the Maps link field, **Then** only the link is kept in that field and the lookup runs on it.

---

### User Story 2 - "We already have this one" (Priority: P2)

A partner pastes a link to a place that is already in the list, perhaps one they blacklisted a
month ago and forgot. Before they save, the form says the place is already there, shows its
status, and for a blacklisted place who blacklisted it and why.

**Why this priority**: The app's promise is "anything except the places we said no to". Adding a
blacklisted place again by accident breaks that promise, and a duplicate clutters the list and
the picker. The fill-in works without this check.

**Independent Test**: Blacklist place A with a reason, then paste A's Maps link into a new add
form; the form warns that A exists and is blacklisted, with who and why, and offers to open A.

**Acceptance Scenarios**:

1. **Given** a place whose link points to the same Google Maps place, **When** a partner pastes that
   link into the add form, **Then** the form warns that the place already exists, shows its name
   and status, and offers to open it.
2. **Given** the existing place is blacklisted, **When** the warning shows, **Then** it also shows
   which partner blacklisted it and the reason.
3. **Given** the warning is shown, **When** the partner still wants to save, **Then** they can save
   the new place, as with the existing duplicate-name warning.
4. **Given** the matching place was removed less than 30 days ago, **When** the warning shows,
   **Then** it says the place is in "recently removed" and offers to restore it instead.

---

### User Story 3 - Fill in places we already saved (Priority: P3)

Places saved before this feature have a Maps link but often no area. On a place's edit form, a
partner taps "Lấy từ link" and the empty fields are filled from the saved link.

**Why this priority**: It makes area filters and the picker's area filter work for old places
without retyping, but it only matters once, for the places saved so far.

**Independent Test**: Take a saved place with a Maps link and no area, open its edit form, tap
"Lấy từ link"; the area is filled in and saves; the name is unchanged.

**Acceptance Scenarios**:

1. **Given** a saved place with a Maps link and an empty area, **When** a partner taps "Lấy từ link"
   on its edit form, **Then** the area is filled in and nothing is saved until they save.
2. **Given** the place's name and area are both filled, **When** the partner taps "Lấy từ link",
   **Then** nothing is overwritten.

---

### Edge Cases

- The link points to a search, a list or directions rather than one place: nothing is filled in
  and the form says the link does not point to a single place.
- The link points to a dropped pin with no named place: the area is filled in, the name is not.
- The partner replaces the link with another one: fields filled from the previous link and not
  edited since are replaced; fields the partner typed or edited are kept.
- The partner saves before the lookup finishes: the place is saved as typed and the late result
  is discarded.
- The phone has no connection, or the lookup takes longer than 5 seconds: the form says the link
  could not be read right now and the place can be saved without it being read.
- The link is not a Google Maps link (TikTok, Facebook, a website): no lookup, it is saved as a
  plain link, as in feature 001.
- A short link that redirects somewhere other than Google Maps: the lookup stops and nothing is
  filled in.
- Google Maps shows the name in English or with a branch suffix ("Pizza 4P's Ben Thanh"): it is
  filled in as given and the partner can shorten it.
- Two places of the same chain (different branches) are different places on Google Maps: no
  duplicate warning between them.

## Requirements *(mandatory)*

### Functional Requirements

**Reading the link**

- **FR-001**: When a partner enters a Google Maps link in the add or edit form, the system MUST
  try to read the place's name and area from it.
- **FR-002**: The system MUST recognise Google Maps short share links and full Google Maps place
  links. Any other link MUST NOT be looked up and is saved as in feature 001.
- **FR-003**: When the pasted text contains a Google Maps link among other text, the system MUST
  keep only the link in the Maps link field.
- **FR-004**: The area MUST be the name of the district the place was in before the 2025
  administrative reform (e.g. "Quận 1", "Bình Thạnh", "Quận 2"), for places in Ho Chi Minh City
  and in Đà Lạt (filled in as "Đà Lạt"). Elsewhere the area MUST stay empty. When the district
  matches an existing area ignoring case and diacritics, the existing spelling MUST be used.
- **FR-005**: Following a short link MUST stop as soon as it leads anywhere other than Google Maps.
- **FR-006**: A lookup MUST give a result or give up within 5 seconds.

**Filling the form**

- **FR-007**: The system MUST fill in only fields that are empty or were filled by an earlier
  lookup and not edited since. It MUST NOT overwrite anything the partner typed.
- **FR-008**: Filled values MUST be visible and editable before saving. A lookup MUST NOT save
  anything by itself.
- **FR-009**: The partner MUST be able to keep typing and save at any time while a lookup runs.
- **FR-010**: When a lookup fails or finds nothing, the form MUST say so in one short line and
  leave the fields unchanged.
- **FR-011**: The edit form of a place with a Maps link MUST offer "Lấy từ link", which runs the
  same lookup on the saved link with the same filling rules.

**Duplicates**

- **FR-012**: When the link points to the same Google Maps place as a place already in the list,
  including blacklisted places and places removed in the last 30 days, the form MUST warn before
  saving, show that place's name and status, and offer to open it.
- **FR-013**: For a blacklisted match, the warning MUST show who blacklisted it and the reason.
  For a recently removed match, it MUST offer to restore it.
- **FR-014**: The duplicate warning MUST NOT block saving.
- **FR-015**: The system MUST remember which Google Maps place each saved link points to, so later
  links can be compared with it.

**Access, privacy and cost**

- **FR-016**: Lookups MUST be available only to signed-in partners and MUST be limited in number
  per partner so the app cannot be used to hammer outside services.
- **FR-017**: A lookup MUST send nothing to outside services beyond the link itself and the
  place's location; no notes, tags, names of partners or other places.
- **FR-018**: Lookups MUST use only free services that need no account with a card on file
  (Constitution IV).

### Key Entities

- **Place**: as defined in feature 001. It gains the identity of the Google Maps place its link
  points to (Google's own reference for it), used only to spot duplicates.
- **Link lookup**: the result of reading one link: the name, the area and the place identity found,
  or why nothing was found. Not stored on its own.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A partner can add a place from a Google Maps share link, with name and area filled
  in, in under 15 seconds (feature 001 allows 30 seconds when typing everything).
- **SC-002**: For 20 share links of restaurants in Ho Chi Minh City and Đà Lạt, the name is right
  for at least 18 and the area for at least 16.
- **SC-003**: 95% of lookups show a result or a failure message within 5 seconds.
- **SC-004**: Across all tests, 0 values typed by a partner are overwritten by a lookup.
- **SC-005**: Pasting the link of a place already in the list warns in every case where both
  links point to the same Google Maps place.
- **SC-006**: Running the feature costs nothing per month.

## Assumptions

- Links come from Google Maps on the partners' phones. Links from Apple Maps, Grab, ShopeeFood,
  TikTok or Instagram are saved as plain links; reading them is out of scope.
- Only the name and the area are filled in. Dishes, price level and tags are not reliably in a
  Maps link and stay manual.
- "Area" means the district as it was before the July 2025 reform, which is how people still
  talk about places; only Ho Chi Minh City and Đà Lạt are covered (see Clarifications). When no
  district can be found, the area stays empty. Adding another city later is a data change, not a
  new feature.
- The name is taken as Google Maps lists it, including branch suffixes; shortening it is left to
  the partner.
- Reading links relies on how Google Maps links look today. If Google changes them, the feature
  falls back to manual entry and nothing else breaks.
- Only Google's reference for the place is stored, to detect duplicates; its coordinates are not
  kept, and showing places on a map is out of scope.
- Places saved before this feature are not compared for duplicates until their link has been read
  once, through "Lấy từ link" or by editing the link; the duplicate-name warning of feature 001
  still applies to them.
- Opening the app straight from the Share menu of another app (Web Share Target) is a separate
  feature.
- The interface is in Vietnamese.
