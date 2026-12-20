# Feature Specification: Offline Viewing

**Feature Branch**: `007-offline-view`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Xem được khi mất mạng. Cache danh sách quán để vẫn mở xem được lúc
ở quán sóng yếu. Spec 001 đang để offline ngoài phạm vi."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open the list with no signal (Priority: P1)

The couple is sitting in a basement restaurant or a crowded street with no signal. One partner
opens the app from the home screen and still sees the shared list of places as it was the last
time the app was online: names, dishes, areas, price levels, tags, statuses and notes. They can
open any place's detail view and tap its Maps link.

**Why this priority**: This is the whole feature. Weak signal is common exactly where the couple
needs the list (in front of a place, in a food street), and today the app shows nothing there.

**Independent Test**: Sign in on a phone with 20 places, open the list once online, switch the
phone to airplane mode, close and reopen the app from the home screen, and confirm the 20 places
and each detail view are shown.

**Acceptance Scenarios**:

1. **Given** a signed-in partner who has opened the list online at least once on this device,
   **When** they open the app with no connection, **Then** the places list from the last successful
   load is shown instead of an error page.
2. **Given** the app is offline, **When** the partner taps a place, **Then** its detail view opens
   with every field saved in feature 001, including who added it, its blacklist record and when it
   was last picked.
3. **Given** the app is offline, **When** the partner taps a place's Maps link, **Then** the link is
   handed to Google Maps as usual (whether Maps can load without a connection is outside this app).
4. **Given** the app is offline, **When** the partner opens "Hôm nay ăn gì?", **Then** today's pick,
   if one was locked in before the app went offline, is shown read-only.

---

### User Story 2 - Know that what we see may be old (Priority: P1)

While offline, a clear marker says the app is offline and when the data was last updated, for
example "Đang offline · Cập nhật lúc 18:42". Actions that change data are visibly unavailable
and say why, so nobody thinks a change was saved when it was not.

**Why this priority**: Showing old data without saying so would mislead: the other partner may
have blacklisted a place an hour ago. A change that silently fails is worse than no offline mode.

**Independent Test**: Load the list online, go offline, and confirm the marker shows the last
update time; try to add a place, change a status and lock in a pick, and confirm each is refused
with a message and nothing is saved.

**Acceptance Scenarios**:

1. **Given** the app is showing stored data because it cannot reach the server, **When** any
   screen is open, **Then** a marker says the app is offline and shows the time of the last
   successful update ("Cập nhật lúc …"), with the date if it was not today.
2. **Given** the app is offline, **When** a partner tries to add or edit a place, change a status,
   blacklist or restore, remove or restore a place, manage tags, or lock in a pick, **Then** the
   action is disabled and the app says a connection is needed ("Cần có mạng để lưu thay đổi").
3. **Given** a partner was typing in a form when the connection dropped, **When** they try to save,
   **Then** the save clearly fails and the typed content stays in the form so they can save it once
   online (as in feature 001's edge cases).
4. **Given** the app is online and the data is fresh, **When** any screen is open, **Then** no
   offline marker is shown.

---

### User Story 3 - Weak signal does not mean waiting (Priority: P2)

With one bar of signal, the app opens straight to the stored list instead of showing a long
spinner, then quietly replaces it with fresh data once the server answers. When the connection
comes back, the app updates by itself without the partner having to do anything.

**Why this priority**: "Sóng yếu" is more common than no signal at all, and a spinner that never
finishes is as useless as an error page. Offline viewing (Story 1) already helps without it.

**Independent Test**: Throttle the connection to a very slow mobile profile, open the app, and
confirm the stored list appears within 1 second and is replaced by fresh data when it arrives;
then go offline, come back online, and confirm the marker disappears and the list updates
without a manual refresh.

**Acceptance Scenarios**:

1. **Given** stored data exists and the connection is slow, **When** the partner opens the app,
   **Then** the stored list is shown within 1 second, with the marker saying it is being updated.
2. **Given** fresh data arrives while the stored list is shown, **When** the update completes,
   **Then** the list and the "Cập nhật lúc …" time are updated without losing the partner's
   current filters, search text or open detail view.
3. **Given** the server has not answered within 5 seconds, **When** the partner is looking at the
   stored list, **Then** the app treats itself as offline and shows the offline marker.
4. **Given** the app is offline, **When** the connection returns, **Then** the app updates the data
   by itself and the offline marker disappears.
5. **Given** a place the partner has open was removed by the other partner, **When** fresh data
   arrives, **Then** the detail view says the place is no longer in the list instead of breaking.

---

### User Story 4 - Browse and filter offline (Priority: P2)

Offline, partners can still narrow the stored list: filter by status, tags, area and price level,
search name and dishes, and show or hide blacklisted places, with the same rules as online.

**Why this priority**: In front of a food street, "which of our places near here are cheap?" is
the question; a long unfiltered list is much less useful. Plain viewing works without it.

**Independent Test**: With 30 stored places, go offline and apply each filter and a search, alone
and combined, and confirm the results match what the same filters show online.

**Acceptance Scenarios**:

1. **Given** the app is offline, **When** a partner applies filters or searches, **Then** the
   results follow the same rules as feature 001 (all selected tags must match; area and search
   ignore case and Vietnamese diacritics).
2. **Given** the app is offline, **When** the list opens with no filter, **Then** blacklisted places
   are hidden by default and can be shown with one action, as online.
3. **Given** filters match nothing offline, **When** they are applied, **Then** the app says no
   place matches and offers to clear the filters.

---

### User Story 5 - Our list stays private on the device (Priority: P1)

The stored list is the couple's private history. Signing out removes it from the device at once,
and nobody who is not signed in can see it, even offline.

**Why this priority**: Constitution VI: leaking the couple's data is worse than any outage. Keeping
a copy on the phone must not create a way around sign-in.

**Independent Test**: Sign in, load the list, sign out, go offline and reopen the app; confirm
only the sign-in screen is shown and no place name appears anywhere. Repeat with a session older
than 30 days.

**Acceptance Scenarios**:

1. **Given** a partner with stored data, **When** they sign out, online or offline, **Then** the
   stored data is removed from the device and the sign-in screen is shown.
2. **Given** a device whose sign-in has expired (30 days without use), **When** the app is opened
   offline, **Then** stored data is removed and the sign-in screen is shown, not the list.
3. **Given** a device that is not signed in, **When** anyone opens the app, online or offline,
   **Then** no stored place data is shown.
4. **Given** the app is offline and nobody is signed in, **When** someone tries to sign in, **Then**
   the app says a connection is needed to sign in.

---

### Edge Cases

- The app is opened offline for the very first time on a device, or after the stored data was
  cleared: a friendly message says the list has not been saved on this device yet and will appear
  once the app opens with a connection ("Chưa có dữ liệu trên máy này, mở lại khi có mạng nhé").
- The phone or browser deletes stored data to free space: the app behaves as on a first offline
  open; nothing breaks and the data is stored again on the next online load.
- The stored data is several days old: it is still shown, and the marker shows the date, not just
  the time.
- The other partner changes a place while this partner is offline: this partner sees the old
  version until the next successful update; there is nothing to merge because no change can be
  made offline.
- A partner is in the middle of a picker round when the connection drops: the current suggestion
  stays visible read-only; "Đổi quán khác", "Quay lại" and "Chốt quán này" are disabled with the
  connection message until the app is back online.
- The "recently removed" view is opened offline: it says a connection is needed; removed places
  are not part of the stored data.
- A partner signs out offline: the device forgets the stored data and the sign-in at once; signing
  in again needs a connection.
- The list grows to 500 places: storing it does not slow down opening, filtering or searching
  offline compared with online.
- The connection flips on and off repeatedly: updates do not show duplicate places, flicker
  between old and new data, or reset the partner's filters.

## Requirements *(mandatory)*

### Functional Requirements

**Opening offline**

- **FR-001**: The installed app MUST open to its own screens when there is no connection, never to
  a browser or system error page.
- **FR-002**: After every successful load of the list, the system MUST store on the device the
  data needed to show offline: every place that is not removed (blacklisted places included), its
  tags, blacklist record and last-picked info, the tag list, today's pick if any, and the time of
  that load.
- **FR-003**: When the server cannot be reached, the system MUST show the stored data for the
  places list, place detail views and today's pick.
- **FR-004**: When no stored data exists, the system MUST show a friendly message that the list
  is not on this device yet and will appear after an online open, instead of an empty list or an
  error.

**Freshness**

- **FR-005**: While stored data is shown, every screen MUST show a marker that the app is offline
  and the time of the last successful update; the date MUST be included when the update was not
  today.
- **FR-006**: When stored data exists, the app MUST show it within 1 second of opening and then
  try to load fresh data, instead of waiting for the server first.
- **FR-007**: If the server does not answer within 5 seconds, the app MUST treat itself as
  offline and show the offline marker.
- **FR-008**: When the connection returns, the system MUST update the data automatically, replace
  the stored copy and remove the offline marker, without the partner doing anything.
- **FR-009**: An update MUST keep the partner's current filters, search text and open screen; if
  the open place no longer exists, the detail view MUST say so.

**Changes while offline**

- **FR-010**: While offline, every action that changes shared data MUST be disabled and say that a
  connection is needed: adding, editing, removing and restoring places; changing status,
  blacklisting and restoring; managing tags; locking in a pick; marking today's pick "been there".
- **FR-011**: Changes MUST NOT be queued for later; a change is either saved on the server or
  clearly not saved.
- **FR-012**: A failed save MUST keep the typed content in the form.

**Browsing offline**

- **FR-013**: Filtering, search and showing or hiding blacklisted places MUST work on the stored
  list with the same rules and default order as feature 001.

**Picker offline**

- **FR-014**: While offline, the picker MUST NOT make new suggestions; "Hôm nay ăn gì?" MUST say
  that picking needs a connection, and show today's pick from the stored data if there is one.
- **FR-015**: A picker round already on screen when the connection drops MUST keep its current
  suggestion visible read-only, with skipping, undo and lock-in disabled until back online.

**Privacy**

- **FR-016**: Stored data MUST be removed from the device when the partner signs out, online or
  offline.
- **FR-017**: Stored data MUST be removed and MUST NOT be shown when the device's sign-in has
  expired, even if the app cannot reach the server to confirm it.
- **FR-018**: Stored data MUST be shown only to a signed-in partner inside the app; the sign-in
  screen and any screen reachable without signing in MUST NOT show it.
- **FR-019**: Signing in MUST require a connection; while offline the sign-in screen MUST say so.

**Usability**

- **FR-020**: Offline viewing MUST work from the home-screen install and in the browser, on the
  phones the couple uses, with the same one-handed layouts as online.

### Key Entities

- **Stored list**: the device's copy of the shared data from the last successful load: places
  (not removed), their tags, blacklist records and last-picked info, the tag list and today's
  pick. Belongs to the signed-in device, is never shared or edited offline, and is replaced as a
  whole on each successful update.
- **Last update time**: when the stored list was last loaded from the server; drives the
  "Cập nhật lúc …" marker.
- **Place**, **Tag**, **Blacklist record**: as defined in feature 001; read only while offline.
- **Pick**: as defined in feature 002; today's pick is read only while offline.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With no connection, a signed-in partner who has opened the app online before sees
  the places list within 1 second of opening the installed app.
- **SC-002**: On a very slow connection, the stored list is shown within 1 second; no screen shows
  only a spinner for longer than that when stored data exists.
- **SC-003**: 100% of offline screens showing stored data carry the offline marker with the last
  update time.
- **SC-004**: 0 changes are reported as saved while offline; every attempted change offline is
  refused with a message.
- **SC-005**: After signing out or after the sign-in expires, 0 place names can be seen on the
  device, online or offline.
- **SC-006**: Within 5 seconds of the connection returning, the list shows fresh data and the
  offline marker is gone, with no manual action.
- **SC-007**: Filtering and searching 500 stored places offline shows results in under 1 second,
  matching the online results for the same data.
- **SC-008**: Running the feature costs nothing per month.

## Assumptions

- This feature revises feature 001's assumption "Offline use is out of scope" for viewing only;
  saving still needs a connection.
- Changes are not queued offline. Queuing would need conflict handling between two partners'
  offline edits, which is more than a first offline step needs; it can be its own feature later.
- The picker does not suggest places offline. Picks are chosen by the server, lock-ins are shared,
  and recent lock-ins change the odds; a local pick could not be locked in and could disagree with
  what the other partner sees. Offline the couple can still browse and filter the stored list.
- Only data needed for the list, detail views and today's pick is stored. The "recently removed"
  view, tag management and the sign-in screen need a connection.
- Places have no photos (feature 001), so the stored list is small text data; a few hundred places
  fit easily on any phone. If the device refuses or deletes the stored copy, the app falls back to
  the first-open-offline message.
- Stored data has no maximum age of its own; it lives as long as the device's sign-in (30 days
  without use) and the offline marker always shows how old it is.
- 1 second to show stored data and 5 seconds before treating a slow server as offline are
  starting values that can be tuned without changing the feature's shape.
- Each device keeps its own stored copy; partners' devices are not synced with each other offline.
- Opening a Maps link offline is handed to Google Maps; whether Maps works offline is outside
  this app.
- No new backing service or paid plan is needed (Constitution II and IV).
- The interface is in Vietnamese.
