# Feature Specification: One-Tap Rating

**Feature Branch**: `012-one-tap-rating`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Feature cho người lười, ít tương tác với app." The owner skipped "share là lưu luôn" and asked for
another one; one-tap rating was chosen because it asks for one optional tap and fills the per-partner rating that the
constitution lists for the first version.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - One tap about yesterday (Priority: P1)

The day after a meal, a partner opens the app. The line "Hôm qua ăn Lẩu Cô Ba" has three faces: 😋 Ngon, 😐 Tạm, 😖 Dở. One tap
and it is done. Whoever does not care ignores it, and it is gone the next day.

**Why this priority**: It is the only moment the app needs something from the partners, and it costs one tap.

**Independent Test**: Lock in a place, move to the next day, tap "Ngon" on one phone and "Dở" on the other; both ratings are kept
apart and shown with the right names.

**Acceptance Scenarios**:

1. **Given** yesterday's final lock-in, **When** a partner opens the home screen, **Then** the line shows the three faces.
2. **Given** the line, **When** a partner taps a face, **Then** the rating is saved for that partner, the face is marked, and
   nothing else is asked.
3. **Given** one partner rated, **When** the other opens the app, **Then** they see that rating with the name and can give
   their own.
4. **Given** a rating, **When** the same partner taps another face, **Then** it is replaced; tapping the marked face removes
   it.
5. **Given** nobody rates, **When** the next day comes, **Then** the line is gone and no reminder follows.

---

### User Story 2 - Suggestions learn from it (Priority: P1)

A place both liked comes up more often, a place someone disliked less often, without anyone setting anything.

**Why this priority**: It is what the partners get back for the tap. Without it the rating is only decoration.

**Independent Test**: With one place both liked, one unrated and one disliked by one partner, draw many suggestions; they appear
in the expected order of frequency, and the disliked one still appears.

**Acceptance Scenarios**:

1. **Given** a place both partners rated "Ngon", **When** suggestions are drawn, **Then** it comes up twice as often as the same
   place without ratings.
2. **Given** a place that either partner rated "Dở", **When** suggestions are drawn, **Then** it comes up half as often, whoever
   of the two it was.
3. **Given** a place both rated "Dở", **When** the second rating is given, **Then** the app offers once to blacklist it, and one
   tap does so.

---

### User Story 3 - See and change ratings (Priority: P2)

A place's detail view shows what each partner thinks of it, and each can change their own at any time, also for places they
visited before this feature.

**Why this priority**: Tastes change and yesterday's line is easily missed. The first two stories work without it.

**Independent Test**: Open an old place, rate it, and see the rating on the other phone; try to change the other partner's
rating and find no way to do it.

**Acceptance Scenarios**:

1. **Given** a place, **When** its detail view opens, **Then** it shows both partners' current ratings, or that there is none.
2. **Given** the detail view, **When** a partner taps a face, **Then** only their own rating changes.
3. **Given** the places list, **When** both partners rated a place "Ngon", **Then** its card shows a small "Cả hai mê".

---

### Edge Cases

- Yesterday's meal is taken back with "Không đi": the ratings given on that line are removed too; "Hoàn tác" brings them back.
- The same place is eaten again: the new rating replaces the partner's old one for the place.
- The place was blacklisted meanwhile: the line has no faces.
- Both partners rate at the same moment: both are kept.
- A place is blacklisted and restored: its ratings are still there.
- A place is removed and restored: the same.
- No connection: ratings show, the faces are disabled.
- Yesterday had no lock-in: no line and no question.

## Requirements *(mandatory)*

### Functional Requirements

**Rating**

- **FR-001**: Each partner MUST be able to rate a place "Ngon", "Tạm" or "Dở", with at most one current rating per partner and
  place.
- **FR-002**: Ratings MUST be stored and shown per partner and MUST NOT be merged into one score.
- **FR-003**: A partner MUST be able to change or remove only their own rating.
- **FR-004**: On the day after a lock-in, the home screen MUST offer the rating for the final one with a single tap, without a
  dialog, text or confirmation.
- **FR-005**: The app MUST NOT remind, block or ask again when nobody rates.
- **FR-006**: Rating MUST be possible for every place that is not blacklisted or removed, from its detail view.
- **FR-007**: Taking yesterday's meal back MUST remove the ratings given for that meal and restore the ones they replaced.

**Effect**

- **FR-008**: In the picker and the suggestion on the home screen, a place's chance MUST be doubled when both partners rated it
  "Ngon" and halved when at least one rated it "Dở". Any other combination MUST NOT change it.
- **FR-009**: These factors MUST apply on top of the existing ones (recently eaten, long not picked), and no place may drop out
  because of a rating.
- **FR-010**: Both partners' ratings MUST have the same effect.
- **FR-011**: When both rated a place "Dở", the app MUST offer to blacklist it to the partner who rated last, once per time this
  happens. It MUST NOT blacklist by itself.

**Showing**

- **FR-012**: The detail view MUST show each partner's rating by name. The places list MUST mark places both rated "Ngon".
- **FR-013**: Ratings MUST be visible offline as part of the stored list.

**Access**

- **FR-014**: Ratings MUST be available only to signed-in partners.

### Key Entities

- **Rating**: one partner's current opinion of one place: the value, when it was given, and the meal it was given for, if any.
- **Place**: as in feature 001; has none, one or two ratings.
- **Pick (lock-in)**: as in feature 002; its line on the next day is where ratings are asked for.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Rating yesterday's meal takes one tap and under 2 seconds from seeing the line.
- **SC-002**: Not rating takes 0 taps and has no consequence.
- **SC-003**: In 1,000 drawn suggestions, a place both liked appears about twice as often as an unrated one (between 1.7 and 2.3
  times), and one disliked by one partner about half as often (between 0.4 and 0.6 times).
- **SC-004**: Over the first month, at least half of the meals get a rating from at least one partner.
- **SC-005**: The feature costs nothing per month.

## Assumptions

- Three faces instead of stars: one tap without thinking.
- The current rating belongs to the place, not to every single meal. A history of ratings is out of scope.
- One partner's dislike is enough to lower the chance, because the couple eats together. It does not matter whose it is.
- Each partner sees the other's rating at once; hiding it until both rated would need another step.
- Filters by rating and a taste profile are out of scope; the profile belongs to phase 2 of the constitution.
- The interface is in Vietnamese.
