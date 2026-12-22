# Feature Specification: Fill a Place From a TikTok Link

**Feature Branch**: `008-tiktok-link-autofill`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Không xài AI: dán link TikTok xong nó tự phân loại, tự điền. Đọc caption
công khai của video, so hashtag và chữ trong caption với tag, món và khu vực đang có; tên quán chỉ
đoán được khi caption ghi rõ. Free, không cần key."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Paste a TikTok link, tags, dishes and area fill themselves in (Priority: P1)

A partner watches a food video on TikTok, taps Share, copies the link and pastes it into "Thêm
quán". A moment later the tags that fit the video (for example "cay", "lẩu") are selected, the
dishes and the area are filled in from the caption, and the caption itself is kept in the note.
The partner types or fixes the name, checks the rest and saves.

**Why this priority**: Most "we should go there" moments happen on TikTok, and picking tags, typing
dishes and guessing the district on a phone is the slow part. Tags, dishes and area are also what
the filters and the picker work on, so filling them makes the saved place useful straight away.

**Independent Test**: Paste the links of 5 known food videos whose captions name the dishes and
the district into an empty add form; each time, within 5 seconds, at least one fitting tag is
selected, the dishes and the area are filled in, the caption is in the note, and the place saves
with the link once a name is typed.

**Acceptance Scenarios**:

1. **Given** the add form with empty tags, dishes, area and note, **When** a partner pastes a
   TikTok video link whose caption contains words matching existing tags, dish names and a
   district, **Then** within 5 seconds those tags are selected, the dishes and the area are filled
   in, and the note holds the caption followed by the link.
2. **Given** the partner has already selected some tags, **When** the link is read, **Then** the
   matching tags are added to the selection and none of the partner's tags is removed.
3. **Given** the caption mentions a district that matches an area already used on another place,
   ignoring case, diacritics and short forms such as "Q1" or "Q.1", **When** the area is filled in,
   **Then** the existing spelling is used.
4. **Given** fields were filled from the link, **When** the partner edits them before saving,
   **Then** their edits are what is saved.
5. **Given** the caption contains no word that matches anything, **When** the link is read, **Then**
   only the note is filled and the form says no tags, dishes or area were found in the caption.
6. **Given** the lookup fails, **When** the partner looks at the form, **Then** a short message says
   the link could not be read, the fields stay as they were, and the place can still be saved with
   the link.

---

### User Story 2 - The name, when the caption says it clearly (Priority: P2)

Many food videos name the place on a line of its own, often after a pin emoji ("📍 Lẩu Bò Cô Ba
- 12 Lê Văn Sỹ, Q3"). When the caption names the place this clearly, the name field is filled in
too. When it does not, the name stays empty for the partner to type.

**Why this priority**: The name is required to save, so filling it saves the most typing, but
captions are written freely and a wrong name is worse than an empty one. The feature is useful
without it.

**Independent Test**: Paste 5 links whose captions mark the place name with a pin and 5 whose
captions do not; the first 5 fill the name correctly, the other 5 leave the name empty.

**Acceptance Scenarios**:

1. **Given** a caption with a line that starts with a pin marker followed by a place name, **When**
   the link is read, **Then** the name is filled with the text after the marker, without the
   address part that follows it.
2. **Given** a caption with no clear marker for the place name and no food place tagged on the post,
   **When** the link is read, **Then** the name stays empty.
3. **Given** the partner has already typed a name, **When** the link is read, **Then** the typed
   name is kept.

---

### User Story 3 - "We already saved this video" (Priority: P3)

A partner pastes a TikTok link for a video already saved on a place, perhaps one the other partner
blacklisted. Before they save, the form says the video is already on that place and shows its
name and status, and for a blacklisted place who blacklisted it and why.

**Why this priority**: The same viral video often reaches both partners. Saving it twice clutters
the list, and saving a blacklisted place again breaks the app's promise. The fill-in works without
this check.

**Independent Test**: Save place A with a TikTok link, blacklist it with a reason, then paste the
same video's link (as a short link or a full link) into a new add form; the form warns that the
video is already on A, shows it is blacklisted with who and why, and offers to open A.

**Acceptance Scenarios**:

1. **Given** a place whose link or note holds a link to the same TikTok video, **When** a partner
   pastes a link to that video, in either the short or the full form, **Then** the form warns that
   the video is already saved on that place, shows its name and status, and offers to open it.
2. **Given** the matching place is blacklisted, **When** the warning shows, **Then** it also shows
   which partner blacklisted it and the reason.
3. **Given** the warning is shown, **When** the partner still wants to save, **Then** they can save
   the new place.

---

### Edge Cases

- The video has no caption, or a caption of only emoji: nothing is filled in and the form says the
  caption has nothing to read.
- The video is private, deleted or region-blocked: the form says the link could not be read and
  the place can be saved with the link.
- A TikTok photo post (slideshow) instead of a video: it is read the same way as a video.
- A link to a TikTok profile, a hashtag page, a sound or a search rather than one post: no lookup,
  and the form says the link does not point to a single post.
- A short TikTok link that redirects somewhere other than TikTok: the lookup stops and nothing is
  filled in.
- The caption mentions several districts (a chain, or "Q1 và Q3"): the area stays empty
  unless the post's tagged location is in one of them (FR-025), and the districts found are shown in
  the message so the partner can pick.
- The caption is a long list of hashtags: only hashtags and words matching existing tags, known
  dish names or districts are used; other hashtags are ignored and never become new tags.
- The caption is longer than the note allows: the note is shortened to fit the 1,000-character
  limit of feature 001, the link is always kept whole, and the form says the text was shortened.
- The note already has text: the caption is not added and the text is left as it was.
- The partner replaces the link with another one: fields filled from the previous link and not
  edited since are replaced; tags selected by the previous link and not touched since are
  unselected; anything the partner typed or picked is kept.
- The partner saves before the lookup finishes: the place is saved as typed and the late result is
  discarded.
- The caption is in English ("best spicy hotpot in District 1"): common English food words and
  "District N" are recognised the same way as their Vietnamese forms.
- A Google Maps link is pasted: feature 003 handles it, not this feature. A link from Instagram,
  Facebook or another app is saved as a plain link, as in feature 001.

## Requirements *(mandatory)*

### Functional Requirements

**Reading the link**

- **FR-001**: When a partner enters a TikTok post link in the add or edit form, in the Maps link
  field or in the note, the system MUST try to read the post's public caption.
- **FR-002**: The system MUST recognise TikTok short share links and full TikTok post links
  (videos and photo posts). Links to profiles, hashtag pages, sounds or searches MUST NOT be read.
- **FR-003**: When the pasted text contains a TikTok link among other text, the system MUST find
  the link in it.
- **FR-004**: Following a short link MUST stop as soon as it leads anywhere other than TikTok.
- **FR-005**: A lookup MUST give a result or give up within 5 seconds.
- **FR-006**: The system MUST read only information TikTok shows publicly to anyone without
  signing in, and MUST NOT sign in to TikTok or use any TikTok account.

**Classifying the caption**

- **FR-007**: The system MUST select every existing tag whose name appears in the caption, as a
  hashtag or as a word, ignoring case. A word written with Vietnamese diacritics MUST match only the
  same diacritics ("ngon nhất" is not "nhật"); a word written without them matches either way.
- **FR-008**: The system MUST also select existing tags that a built-in list of common food words
  links to them (for example "lẩu" or "hotpot" to "lẩu", "cay" or "spicy" to "cay"). The built-in
  list MUST cover at least the starter tags of feature 001.
- **FR-009**: The system MUST NOT create a tag from a caption. Words that match no existing tag
  are ignored.
- **FR-010**: The system MUST fill the dishes with the known dish names found in the caption, in
  the order they appear, without repeats, within the dishes limit of feature 001.
- **FR-011**: The system MUST recognise districts of Ho Chi Minh City and Hanoi, and Đà Lạt, written in full
  ("Quận 1", "Bình Thạnh"), in short forms ("Q1", "Q.1", "Q 1") and in English ("District 1").
  The area MUST be filled in only when exactly one district is found, in the form partners already
  use; when it matches an existing area ignoring case and diacritics, the existing spelling MUST be
  used.
- **FR-012**: The system MUST fill the name only when the caption names the place on a line
  starting with a pin marker (📍 or similar), taking the text after the marker up to the first
  separator before an address (" - ", ",", "|" or a house number), trimmed and within the name
  limit of feature 001. Otherwise the name MUST stay empty, except as FR-025 allows.
- **FR-013**: When the note is empty or holds only the link, the system MUST fill it with the caption
  followed by the link, shortened as in feature 001's note limit with the link kept whole. In a note
  with other text, only the TikTok link itself MAY be replaced, by the full form of the same link.
- **FR-025**: When the creator tagged a location on the post, the system MUST use it only for what the
  caption leaves open: the name, when the tagged location is a food place, and the area, when its
  address or name gives a district. When the caption names several districts, the tagged one MUST be
  used if it is among them. A tagged city alone MUST NOT fill the name.

**Filling the form**

- **FR-014**: The system MUST fill in only fields that are empty or were filled by an earlier
  lookup and not edited since. It MUST NOT overwrite anything the partner typed, and MUST NOT
  unselect a tag the partner picked.
- **FR-015**: Filled values and selected tags MUST be visible and editable before saving, and
  values that came from the link MUST be marked as such until the partner edits them. A lookup
  MUST NOT save anything by itself.
- **FR-016**: The partner MUST be able to keep typing and save at any time while a lookup runs.
- **FR-017**: When a lookup fails or finds nothing to fill, the form MUST say so in one short line
  and leave the fields unchanged.
- **FR-018**: The edit form of a place whose link or note holds a TikTok link MUST offer "Lấy từ
  link", which runs the same lookup with the same filling rules.

**Duplicates**

- **FR-019**: When the pasted link points to the same TikTok post as a link in another place's
  Maps link field or note, including blacklisted places and places removed in the last 30 days,
  the form MUST warn before saving, show that place's name and status, and offer to open it. For a
  blacklisted match it MUST show who blacklisted it and the reason.
- **FR-020**: The duplicate warning MUST NOT block saving.

**Access, privacy and cost**

- **FR-021**: Lookups MUST be available only to signed-in partners and MUST be limited in number
  per partner so the app cannot be used to hammer TikTok.
- **FR-022**: A lookup MUST send nothing to outside services beyond the link itself; no notes,
  tags, names of partners or other places.
- **FR-023**: Captions read from TikTok MUST NOT appear in logs.
- **FR-024**: Lookups MUST use only free services that need no account, no key and no card on file
  (Constitution IV), and MUST NOT use any AI or language model service.

### Key Entities

- **Place**: as defined in feature 001. This feature only fills its name, dishes, area, tags and
  note; it adds no new stored field.
- **TikTok lookup**: the result of reading one link: the caption, the post it points to, and the
  tags, dishes, area and name found in it, or why nothing was found. Not stored on its own.
- **Food word list**: a built-in list linking common food words in Vietnamese and English to tag
  names, and a list of known dish names. Shipped with the app; editing it in the app is out of
  scope.
- **District list**: the districts of Ho Chi Minh City and Hanoi with their full, short and English
  forms.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A partner can add a place from a TikTok link, with tags, dishes and area filled in,
  in under 20 seconds including typing the name (feature 001 allows 30 seconds when typing
  everything).
- **SC-002**: For 20 links of food videos from Vietnamese creators, at least 15 get at least one
  fitting tag selected, and no more than 2 get a tag that does not fit.
- **SC-003**: Among those 20, for every caption that names exactly one district, the area is right
  in at least 9 of 10 cases.
- **SC-004**: Among those 20, a wrong name is filled in no more than 2 times; an empty name counts
  as acceptable.
- **SC-005**: 95% of lookups show a result or a failure message within 5 seconds.
- **SC-006**: Across all tests, 0 values typed and 0 tags picked by a partner are overwritten or
  unselected by a lookup.
- **SC-007**: Running the feature costs nothing per month.

## Assumptions

- Links come from TikTok on the partners' phones. Instagram, Facebook, YouTube and other apps are
  saved as plain links; reading them is out of scope.
- Only the caption and the location tagged on the post are read; both are public (owner decision,
  2026-12-22). The video, its sound, text drawn on the video and comments are out of scope.
- Classification is rule-based: matching words against existing tags, a built-in food word list,
  a dish list and a district list. No AI is used; a later feature may add one on top of these
  rules.
- The price level is not filled in: prices in captions are usually per dish, not per person, so
  they do not map reliably to the price bands of feature 001.
- Districts cover Ho Chi Minh City, Hanoi and Đà Lạt, where the couple eats. Other cities leave the area
  empty.
- A TikTok link stays in the field it was pasted into. When feature 006 is present, a shared
  TikTok post lands in the note, and this feature reads it there.
- When feature 003 is present, its rules for Google Maps links are unchanged; this feature only
  handles TikTok links. Both can run on one form: a Maps link in the Maps link field and a TikTok
  link in the note.
- Two links point to the same TikTok post when they lead to the same post, whatever their form
  (short or full, with or without tracking parameters).
- Reading captions relies on what TikTok shows publicly today. If TikTok changes or limits it, the
  feature falls back to manual entry and nothing else breaks.
- The interface is in Vietnamese.
