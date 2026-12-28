# Feature Specification: New Places This Week

**Feature Branch**: `020-new-places-corner`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Lâu lâu gợi ý quán mới nổi trên TikTok" → the version that follows a few chosen reviewers with TikTok's own embed.

The list only grows when a partner happens to see a video. TikTok offers no official way to ask what is trending nearby, but it lets any page
show a creator's newest videos. A few reviewers they trust, one each week, bring new places to them.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See what is new (Priority: P1)

A partner opens the app, taps "Quán mới tuần này" and sees the newest videos of this week's reviewer.

**Why this priority**: It is the feature: new places without searching.

**Independent Test**: With two reviewers on the list, both phones name the same one this week and the other one next week.

**Acceptance Scenarios**:

1. **Given** reviewers on the list, **When** a partner opens the home screen, **Then** one line names this week's reviewer and opens their videos.
2. **Given** a new week starts on Monday, **When** the app opens, **Then** it is the turn of the reviewer not shown for the longest time.
3. **Given** a good video, **When** its link is copied, **Then** "Dán link" on the same screen saves the place.
4. **Given** TikTok does not load, **When** the screen is open, **Then** it says so and links to the profile.

### User Story 2 - Choose the reviewers (Priority: P1)

Either partner adds a reviewer by name or link, takes one from the suggestions, or removes one.

**Why this priority**: Without a reviewer on the list there is nothing to see.

**Independent Test**: With an empty list, add one suggested reviewer and one by link: both phones list the two and who added them.

**Acceptance Scenarios**:

1. **Given** a name, a profile link, a video link or a short link, **When** it is added, **Then** the reviewer is on the list for both.
2. **Given** an empty list, **When** the screen opens, **Then** a few suggested reviewers can be added with one tap each.
3. **Given** this week's reviewer is removed, **When** the screen refreshes, **Then** the next one takes the week.

### Edge Cases

- A name that does not exist, a private account: TikTok's embed says so; the app does not check.
- A partner wants to see somebody else: "Xem" on the list shows them on this phone only; the week stays.
- No connection: the line on the home screen is hidden and the screen says it needs one.

## Requirements *(mandatory)*

- **FR-001**: The app MUST show the videos only with TikTok's official creator embed and MUST NOT read or store them.
- **FR-002**: The same reviewer MUST show for both partners from Monday to Sunday, Vietnam time.
- **FR-003**: TikTok's embed MUST load only on this screen, and its code MUST NOT run in the app's page.
- **FR-004**: Both partners MUST be able to add and remove reviewers; the list MUST show who added each. At most 30.
- **FR-005**: Following a short link MUST count towards the lookup limit of feature 003.
- **FR-006**: Suggested reviewers MUST NOT be on the list until a partner adds them.

### Key Entities

- **Reviewer**: a TikTok user name, who added it and when, and the last week it was shown.

## Success Criteria *(mandatory)*

- **SC-001**: This week's videos are one tap from the home screen.
- **SC-002**: With n reviewers, each is shown once in n weeks.
- **SC-003**: The feature costs nothing per month.

## Assumptions

- "New" means newest from people they trust; the app does not know what is trending.
- Saving takes a copied link: tapping a video opens it on TikTok, where its link can be copied.
