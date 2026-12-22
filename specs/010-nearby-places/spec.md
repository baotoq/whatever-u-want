# Feature Specification: Places Near Me

**Feature Branch**: `010-nearby-places`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Gần đây có gì: sắp quán theo khoảng cách từ chỗ đang đứng. Chỉ làm được với quán có toạ
độ lấy từ link Maps, quán cũ phải lấy lại từ link."

## Clarifications

### Session 2026-12-22

- Q: Free sources give a position for only about half of the links shared from phones, and 1 in 5 of those is wrong. Use
  them, or only exact positions? → A: Use them, marked as approximate.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - What is near us right now? (Priority: P1)

The couple is out and hungry. A partner taps "Gần đây", allows location, and sees their saved places with the
nearest first, each with its distance. Places whose position is unknown are listed below, not hidden.

**Why this priority**: This is the question the feature answers. The area filter only helps when they know which
district they are in, and does nothing at its border.

**Independent Test**: With five places at known positions and one without, stand at a known point and open "Gần đây";
the five show in the right order with the right distances, and the sixth shows under "Chưa có vị trí".

**Acceptance Scenarios**:

1. **Given** places with a position, **When** a partner opens "Gần đây" and allows location, **Then** they are listed
   nearest first with a distance such as "350 m" or "2,4 km".
2. **Given** filters for tag, price or status, **When** they are set, **Then** only matching places are listed, still
   nearest first; blacklisted places are hidden unless asked for, as in the places list.
3. **Given** the partner refuses location, **When** "Gần đây" opens, **Then** it says location is needed and how to
   allow it, and offers the normal list with its area filter.
4. **Given** the partner has moved, **When** they tap "Cập nhật vị trí", **Then** the order and distances follow the new
   position.
5. **Given** places without a position, **When** the list shows, **Then** they are under "Chưa có vị trí" with a way to
   add one.

---

### User Story 2 - Places get a position (Priority: P1)

A new place gets its position from its Google Maps link when it is saved. Places already in the list get theirs in one
go or one by one. For a place whose link has no position, a partner who is there taps "Đang ở quán này".

**Why this priority**: Without positions the first story shows nothing. Links shared from the Google Maps **phone app
carry the address but no position**, and places are mostly added on a phone, so links alone are likely not enough.

**Independent Test**: Add one place with a browser link, one with a phone link, and one without a link. The first has an
exact position, the second an approximate one or none, the third none until "Đang ở quán này" is tapped there.

**Acceptance Scenarios**:

1. **Given** a Maps link that contains a position, **When** the place is saved, **Then** it has that exact position.
2. **Given** a Maps link without a position but with Google's place reference, **When** the place is saved and the
   reference points into the place's own district, **Then** it has an approximate position, shown as "khoảng 1,2 km".
3. **Given** a reference that points elsewhere or is missing, **When** the place is saved, **Then** it is saved without a
   position.
6. **Given** an approximate position that is wrong, **When** either partner taps "Sai vị trí", **Then** the place has no
   position and the same estimate does not come back.
4. **Given** a partner standing at a place, **When** they tap "Đang ở quán này" on its detail view and confirm, **Then**
   the place takes the phone's position as exact, replacing an approximate one.
5. **Given** older places with a Maps link and no position, **When** a partner taps "Tìm vị trí cho quán cũ", **Then**
   the app works through them, shows its progress, and says how many were found and which were not.

---

### User Story 3 - Pick from what is near (Priority: P2)

In "Hôm nay ăn gì?", a partner limits the suggestions to places within a chosen distance.

**Why this priority**: It joins "near" with the picker the couple already uses. The nearby list is useful alone.

**Independent Test**: With three places within 1 km and three beyond, choose "Trong 1 km" and take suggestions until none
are left; only the three near ones appear.

**Acceptance Scenarios**:

1. **Given** the picker, **When** a partner chooses 1, 3 or 5 km and allows location, **Then** only places within that
   distance are suggested, with the other filters and chances unchanged.
2. **Given** no place within the distance, **When** a suggestion is asked for, **Then** the app says so and offers a
   larger distance.
3. **Given** a distance is set, **When** some matching places have no position, **Then** the app says how many were left
   out.

---

### Edge Cases

- The phone's position is rough (indoors, location set to approximate): the app says distances are approximate and
  gives the uncertainty when it is more than 500 m.
- Finding the position takes long: after 10 seconds the app stops, says so and offers to retry.
- The partner is far from every place, for example in another city: the list still shows, with large distances.
- Two places at the same distance, such as in one food court: ordered by name.
- The Maps link of a place changes: the position is taken again from the new link. A position set by "Đang ở quán này" is
  kept only if the partner says so.
- The link is removed: a position from the link goes with it; one set by a partner stays.
- "Đang ở quán này" is tapped more than 5 km from an exact position the place already has: the app shows the difference
  and asks again.
- No connection: the nearby list works on the stored list of feature 007 if the phone can find its position; changing
  positions is disabled.
- A chain with several branches: each saved place has its own position.
- The search for old places is interrupted: found positions stay, and starting again continues with the rest.

## Requirements *(mandatory)*

### Functional Requirements

**Nearby list**

- **FR-001**: The app MUST offer "Gần đây" in one tap from the places list, showing places nearest first with their
  distance from the phone in a straight line.
- **FR-002**: Distances MUST show in metres rounded to 50 below 1 km, and in kilometres with one decimal from 1 km. An
  approximate position MUST be marked with "khoảng".
- **FR-003**: The places list's filters and its rule for blacklisted places MUST apply. Removed places MUST NOT show.
- **FR-004**: Places without a position MUST be listed separately, never dropped silently.
- **FR-005**: A partner MUST be able to refresh the position, and the list MUST show how old it is.

**The partner's location**

- **FR-006**: The app MUST ask for location only when a partner uses a function that needs it, never on opening the app.
- **FR-007**: The partner's location MUST stay on the phone. It MUST NOT be sent to the server, stored, logged, or shown
  to the other partner. The only exception is FR-011, after a confirmation that says so.
- **FR-008**: The app MUST NOT follow the partner's location in the background.
- **FR-009**: Everything else MUST work when location is refused.

**Positions of places**

- **FR-010**: When a Maps link contains a position, saving the place MUST store it as exact. Otherwise, when
  Google's place reference in the link points into the district named by the place's area, that position MUST be stored as
  approximate. The address MUST NOT be used to guess a position.
- **FR-011**: Either partner MUST be able to set a place's position to where they stand, after confirming, for any place
  not removed. The system MUST record who did.
- **FR-018**: Either partner MUST be able to drop a place's position. A dropped estimate MUST NOT be stored again from the
  same link. An approximate distance MUST be shown together with the place's area.
- **FR-012**: A position set by a partner MUST win over one from a link, and an exact one over an approximate one.
- **FR-013**: The app MUST offer to find positions for all places that have a Maps link and no position, in one action,
  continuing after an interruption and reporting the places that were not found.
- **FR-014**: Finding a position MUST NOT change any other field and MUST NOT delay saving a place.
- **FR-015**: Lookups MUST use only free sources that need no card, within their rules, and MUST send nothing but the
  link.

**Picker**

- **FR-016**: The picker MUST offer a distance limit of 1, 3 or 5 km, off by default, that combines with its other
  filters and keeps its chances.
- **FR-017**: With a limit set, the picker MUST say how many matching places have no position.

### Key Entities

- **Place position**: where a place is, whether it is exact or approximate, where it came from (link, place reference or partner)
  and, for a partner, who set it. A place has none or one.
- **Partner location**: the phone's position at one moment and its uncertainty. Exists only on the phone while in use.
- **Place**: as in feature 001, extended with its position.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A partner sees the nearest places within 5 seconds of tapping "Gần đây" in 9 of 10 tries outdoors.
- **SC-002**: For 10 places with an exact position, the shown distance is within 100 m of the straight line on a map.
- **SC-003**: For 20 real places added from the Maps phone app, at least 8 get a position, and at most 1 in 4 of
  those is more than 1 km off.
- **SC-004**: After "Tìm vị trí cho quán cũ", at least 40% of the older places with a Maps link have a position.
- **SC-005**: In a check of all requests and logs during use, the partner's location appears 0 times outside the
  confirmed "Đang ở quán này".
- **SC-006**: The feature costs nothing per month.

## Assumptions

- Distance is a straight line. Routes, travel time and traffic are out of scope; the place's Maps link does that.
- No map is shown; a list answers the question. A map may be a later feature.
- Only saved places are listed. Finding new places nearby would need a paid service and is out of scope.
- Feature 003 found that links from the Maps phone app have an address but no position, so many positions are approximate
  or missing at first. "Đang ở quán này" fixes them over time.
- SC-003 and SC-004 follow from measurements on public links (plan research R1), not from the couple's own places.
- The picker limit needs the choice of near places without sending the partner's location; how is decided in the plan.
- That most places are added on a phone is assumed, not measured.
- The interface is in Vietnamese.
