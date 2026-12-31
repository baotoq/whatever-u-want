# Feature Specification: 20 More Ready-Made Tags

**Feature Branch**: `026-more-ready-made-tags`

**Created**: 2026-12-28

**Status**: Implemented on 2026-12-27 (#13). This spec was written afterwards and describes how the app works now.
Extended on 2026-12-31 with 8 popular foods.

**Input**: Feature request: "Ít tag quá, thêm 20 cái nữa." Later: "Thêm một số cái tag nữa, mà phải popular, mấy cái tag popular hay bấm."

The app started with ten tags. They name some kinds of food, but not where a place is good for a family, open late or has air conditioning. The
couple can create tags, but typing them one by one on a phone is work the app can take over.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pick a tag instead of typing it (Priority: P1)

A partner saves a place and finds "vỉa hè", "nhóm đông" or "hải sản" among the tags to choose from.

**Why this priority**: It is what was asked for.

**Independent Test**: Open "Thêm quán": 38 ready-made tags can be chosen with one tap each.

**Acceptance Scenarios**:

1. **Given** the form of a place, **When** a partner looks at the tags, **Then** the new ones are there next to the first ten.
2. **Given** the couple had already made one of them, also with other capitals or accents, **When** the new tags arrive, **Then** theirs stays as it is and there is no second one.
3. **Given** a new tag that they do not want, **When** a partner deletes or renames it, **Then** it does not come back.

---

### User Story 2 - The app chooses them by itself (Priority: P2)

A pasted TikTok link whose caption says "quán nhậu vỉa hè, mở tới khuya" selects "nhậu", "vỉa hè" and "ăn khuya".

**Why this priority**: Tags that fill themselves in are used; the first story works without it.

**Independent Test**: Read captions with and without the words, among them ones that only sound alike, and compare the tags.

**Acceptance Scenarios**:

1. **Given** a caption or the name of a place that says one of the new tags in its own words, **When** the link is read, **Then** the tag is selected.
2. **Given** a caption with a word that only sounds alike, such as the street "Phạm Hồng Thái", **When** it is read, **Then** "thái" is not selected.
3. **Given** a caption that says the opposite, such as "không có máy lạnh", **When** it is read, **Then** the tag is not selected.
4. **Given** a place tagged only "đồ ngọt", **When** the app looks for a meal, **Then** it counts as a dessert place (feature 019).

---

### Edge Cases

- Places saved before: they keep their tags. One without any tag can get some the next time it is changed, as in feature 014.
- The app is in English: the tags stay in Vietnamese, like all of the couple's own words (feature 021).
- A partner deleted a tag: links do not select it any more.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: These tags MUST be ready to choose:
  - food: thái, trung hoa, món âu, hải sản, buffet, ăn vặt, đồ ngọt, trà sữa, nhậu
  - popular foods: cơm, món nước, mì cay, bánh mì, gà rán, pizza, ốc, healthy
  - when: ăn sáng, ăn khuya
  - the place: view đẹp, yên tĩnh, máy lạnh, ngoài trời, vỉa hè, sang trọng, dễ đậu xe
  - who with: gia đình, nhóm đông
- **FR-002**: A tag that exists MUST NOT be changed or doubled. Names are the same when they differ only in capitals and accents (feature 001).
- **FR-003**: The new tags MUST be ordinary ones: renamed, merged and deleted like any other.
- **FR-004**: Reading a TikTok link or the name of a place MUST select the new tags by word lists, without AI, and only those that exist.
- **FR-005**: The word lists MUST leave out names of streets and people and phrases that say the opposite, as far as they are known.
- **FR-006**: A place whose only food is "đồ ngọt" MUST count as a dessert place; with "thái", "trung hoa", "món âu" or "món nước" it MUST count as a place to eat.
- **FR-007**: The arrival of the tags MUST NOT change any saved place.

### Key Entities

- **Tag**: as in feature 001.

## Success Criteria *(mandatory)*

- **SC-001**: 38 tags can be chosen without typing.
- **SC-002**: The captions collected as examples give the expected tags, look-alikes included.
- **SC-003**: The feature costs nothing per month.

## Assumptions

- The 20 names and the 8 popular foods were chosen by default, for owner review.
- 38 tags still fit in the form; typing narrows them.
