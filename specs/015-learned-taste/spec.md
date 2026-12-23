# Feature Specification: The App Learns the Couple's Taste

**Feature Branch**: `015-learned-taste`

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "Tự học gu: app nhìn tụi mình hay chốt, hay Đổi và chấm ngon/dở loại nào, rồi cho loại đó ra nhiều hoặc
ít hơn. Quán mới thêm cũng được hưởng."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Kinds of food the couple likes come up more (Priority: P1)

The app looks at what the couple chose, turned down, rated and blacklisted, and sees which tags do better or worse than the rest.
Places with those tags come up more or less often, including places nobody has tried yet. Nobody has to set anything.

**Why this priority**: It is the feature. Without it, a new place always starts with the same chance, whatever its kind.

**Independent Test**: Choose hotpot places several times and turn down grill places on several days. A new hotpot place then comes
up more often than a new grill place.

**Acceptance Scenarios**:

1. **Given** a tag the couple often chooses, **When** the app suggests places, **Then** an untried place with that tag comes up more
   often than one without a learned tag.
2. **Given** a tag the couple often turns down or finds bad, **When** the app suggests places, **Then** an untried place with that
   tag comes up less often, but still comes up.
3. **Given** a tag with only a few signs, **When** the app suggests places, **Then** that tag changes nothing.
4. **Given** a place a partner has rated, **When** the app suggests places, **Then** that rating counts and the learned taste does not.
5. **Given** one partner likes a kind and the other does not, **When** the app learns, **Then** both count the same and cancel out.

---

### User Story 2 - The couple sees what was learned and can switch it off (Priority: P2)

The tag list says which tags the app takes for "Hợp gu" and which for "Ít hợp gu". Either partner can tell the app to stop learning
from a tag.

**Why this priority**: A wrong conclusion must be visible, or the suggestions seem broken. Learning works without it.

**Independent Test**: With a learned tag, open the tag list: it is marked. Tap "Đừng tính gu": the mark is gone and new places with
that tag come up as usual.

**Acceptance Scenarios**:

1. **Given** a learned tag, **When** the tag list opens, **Then** the tag is marked, with the number of times it was chosen and
   turned down.
2. **Given** a marked tag, **When** a partner taps "Đừng tính gu", **Then** it has no effect for either partner until one of them taps
   "Tính gu lại".
3. **Given** a tag without enough signs, **When** the tag list opens, **Then** it has no mark.

---

### Edge Cases

- A couple that turns down almost everything: tags are compared with the couple's own average, so not every tag becomes "Ít hợp gu".
- A tag on nearly every place says nothing about taste and has no effect.
- A place with one liked and one disliked tag: the effects are averaged.
- One place chosen again and again: it counts at most 3 times for its tags, so that a favourite place does not pass for a kind of food.
- Changing one's mind on the same day: only the last choice of a day counts.
- "Không đi" and deleted history entries no longer count.
- A tag is renamed: what was learned stays. Tags are merged: the places of both count for the one that remains. A tag is
  deleted: it is forgotten.
- A partner corrects a place's tags: its past counts for the new tags.
- Tastes change: only the last 180 days count.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST learn per tag from the last 180 days: places chosen and ratings "Ngon" count for a tag; days turned down
  (feature 014), ratings "Dở" and blacklisting count against it. "Tạm" MUST NOT count.
- **FR-002**: A tag MUST have an effect only from 6 signs on, from at least 3 different places.
- **FR-003**: A tag MUST be judged against the couple's average over all places, not on its own. Places never chosen are part of that
  average, so choices alone are enough to learn from.
- **FR-004**: The learned taste MUST change a place's chance by at most a factor of 1.5 up or down, on top of the rules of features
  002, 004 and 014. No place may drop out because of it.
- **FR-005**: For a place with a rating from either partner, the rules of feature 012 MUST apply and the learned taste MUST NOT.
- **FR-006**: It MUST apply on the home screen and in the picker.
- **FR-007**: Both partners' signs MUST have the same weight, and stored ratings MUST stay per partner.
- **FR-008**: The tag list MUST mark learned tags, with how often they were chosen and turned down.
- **FR-009**: Either partner MUST be able to switch learning off and on again for a tag.
- **FR-010**: Learning MUST NOT ask questions, send reminders or use outside services.

### Key Entities

- **Tag**: also knows whether learning is switched off for it.
- **Learned taste**: worked out from choices, turn-downs, ratings and blacklistings whenever it is needed; not stored.

## Success Criteria *(mandatory)*

- **SC-001**: With clear signs for a tag, an untried place with it comes up 1.3 to 1.5 times as often as one without a learned tag.
- **SC-002**: With fewer signs than required, chances are the same as before this feature.
- **SC-003**: The couple does nothing for it: no new tap in choosing a place.
- **SC-004**: The feature costs nothing per month.

## Assumptions

- Turn-downs exist only since feature 014, so at first the app learns mostly from choices and ratings.
- The taste is the couple's, not one per partner. Separate profiles and choosing by them stay out of scope.
- The constitution places a "partner taste profile" in phase 2. This feature needs none of that phase's infrastructure, but the owner
  has agreed to start it now (constitution 1.2.0).
- Price and area are not learned, only tags.
- The interface is in Vietnamese.
