# Feature Specification: What Are You Craving?

**Feature Branch**: `022-cravings`

**Created**: 2026-12-27

**Updated**: 2026-12-27, from six cravings to twelve

**Status**: Draft

**Input**: User description: "Nút \"Đang thèm gì?\": chạm \"món nước\" hay \"ăn nhẹ\" là ra quán."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - One tap from a craving to a place (Priority: P1)

A partner knows roughly what they feel like eating. On the home screen they tap one of twelve cravings, such as "Món nước",
"Ăn nhẹ", "Hải sản" or "Đồ Nhật", and a place that fits is on the screen, ready to be locked in or swapped for another one.

**Why this priority**: It is the feature.

**Independent Test**: With a noodle soup place and a place of unknown food saved, "Món nước" shows the first and never the second.

**Acceptance Scenarios**:

1. **Given** places are saved with no extra work, **When** a craving is tapped, **Then** a fitting one shows, judged by its name, dishes and tags.
2. **Given** filters were left on in the picker, **When** a craving is tapped at home, **Then** they do not apply, and they are still there under "Hôm nay ăn gì?".
3. **Given** no saved place fits, **When** the craving is tapped, **Then** the app says so and offers the other cravings and any place.

### Edge Cases

- A dry dish that starts like a soup ("bún chả", "hủ tiếu khô") is not "Món nước".
- A place can fit several cravings: a hotpot place is both "Món nước" and "Ăn cho đã".
- A place whose name, dishes and tags name no known food fits no craving.

## Requirements *(mandatory)*

- **FR-001**: A craving MUST be one tap away on the home screen and lead straight to a place.
- **FR-002**: Rejected and removed places MUST never come up; ratings, recent meals and turn-downs MUST weigh as in the picker.
- **FR-003**: Neither partner MUST have to label places for this. No AI and no outside service is used.

## Success Criteria *(mandatory)*

- **SC-001**: From the home screen to a suggested place takes one tap.
- **SC-002**: The example places in the tests fit the expected cravings, look-alikes included.
- **SC-003**: The feature costs nothing per month.

## Assumptions

- Twelve cravings are enough to choose from at a glance; the couple cannot add their own.
- A wrong guess is corrected with a dish or a tag on the place.
