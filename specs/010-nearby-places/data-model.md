# Data Model: Places Near Me

**Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

## `places`: new columns

| Column | Type | Rules |
|---|---|---|
| `lat`, `lng` | double, nullable | Both or neither; within Vietnam (8–24, 102–110) |
| `position_source` | enum `partner`, `link`, `place_id`, nullable | Set exactly when there is a position |
| `position_by` | int, nullable | Partner; only with `partner` |
| `position_rejected` | text, default `''` | The link whose position a partner dropped, so it does not come back |

One migration, no data change. Exact: `partner`, `link`. Approximate: `place_id`.

## Rules

| Event | Result |
|---|---|
| Place saved with a link that has a position | `link` |
| Saved with a place ID only | `place_id` if its cell lies in the district named by the place's area and it was not rejected; else none |
| The link changes | Position taken again from the new link; a `partner` position stays unless the partner chose otherwise |
| The link is removed | `link` and `place_id` positions go, `partner` stays |
| "Đang ở quán này" | `partner`, replaces anything |
| "Sai vị trí" | Position removed; one that came from a link is not taken from that link again |
| Area, name or other fields change | An existing position stays; a place without one is tried again |

## Sent to the phone

`position` on every place: `null` or `{"lat", "lng", "exact", "by"}`. Part of the stored list of feature 007 without
further work.

## Only on the phone

- **Partner location**: latitude, longitude, accuracy and time, in memory while the screen is open. Never in storage.
- **Distance limit** of the picker (none, 1, 3, 5 km): remembered with the picker's other filters. The list of near IDs is
  not.
