# Feature Specification: A Corner for Shopping

**Feature Branch**: `038-shopping`

**Created**: 2026-12-31

**Status**: Draft

**Input**: User description: "Có nên làm thêm một feature liên quan đến việc shopping, lưu chỗ shopping nào nọ, ví dụ như sắp mua đồ Tết nè, áo quần nè." Of the options offered, "Mục Shopping riêng" was chosen: save places to shop at like places to eat at, with tags such as clothes, Tết things, gifts and cosmetics, and never have one come up when a place to eat at is picked.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Save a place to shop at (Priority: P1)

A partner saves a shop, market or mall, and finds it again when they go shopping.

**Independent Test**: From the home screen open "Shopping", add a place with the tag "đồ Tết": it is on the shopping list.

**Acceptance Scenarios**:

1. **Given** the home screen, **When** a partner taps "Shopping" under "Đi chơi", **Then** the list of shopping places opens, with search, filters, a map and "Thêm chỗ".
2. **Given** the form for a shop, **When** it opens, **Then** it offers shopping tags and asks for no dishes.
3. **Given** a Google Maps link, **When** it is pasted into the form, **Then** name and area are filled in as for a place to eat at.
4. **Given** a saved shop, **When** its page is opened, **Then** it can be marked "Muốn ghé", "Đã ghé" or "Chỗ quen", and shows nothing about meals.

### User Story 2 - Shops stay out of deciding where to eat (Priority: P1)

**Independent Test**: Save only a shop: "Hôm nay ăn gì?" has nothing to pick.

**Acceptance Scenarios**:

1. **Given** a shop, **When** a place to eat at is picked, suggested, craved, missed, listed nearby or named as a backup, **Then** it is never the shop.
2. **Given** a shop, **When** the list, the map or the tags of places to eat at are opened, **Then** the shop and the shopping tags are not there.

### Edge Cases

- A restaurant in a mall can be saved with the same Maps link as the mall; only a place of the same kind counts as already saved.
- Tags of the two kinds are apart, also when they have the same name.
- An unsaved shop is kept apart from an unsaved place to eat at.
- Deleted shops are under "Mới xoá" with the other deleted places, marked "Shopping".
- Offline, the shopping list and each shop can be viewed; phones with data from before this feature show all of it as places to eat at.

## Requirements *(mandatory)*

- **FR-001**: Every place and tag MUST have a kind, which is food for all that exist, and which cannot change.
- **FR-002**: Whatever picks, suggests or locks in a meal MUST use places of kind food only, and refuse others.
- **FR-003**: The app MUST come with shopping tags, at least for clothes, Tết things, gifts and cosmetics.
- **FR-004**: A shop MUST NOT be given food tags or dishes by the app.

## Success Criteria *(mandatory)*

- **SC-001**: A shop is saved with its name and one tag in under 20 seconds.

## Assumptions

- "Dán link" on the home screen and the iPhone shortcut save places to eat at; a shop is added from the shopping corner.
- A list of things to buy and food suggestions near a shop were offered and not chosen.
- Tag names are data, so they stay Vietnamese when the app is in English.
