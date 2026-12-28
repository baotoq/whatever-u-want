# Data Model: Unsaved Text Is Not Lost

No table changes. On the phone, `localStorage["wuw.draft.<place id>"]` or `["wuw.draft.new"]`:

| Field | Meaning |
|---|---|
| `base` | The form when it was opened |
| `values` | The form now: name, dishes, area, price, link, note, tags |
| `mapsPlaceId`, `position` | Read from a Maps link (features 003 and 010) |
| `keepPosition` | Whether a position given by a partner stays |

| Event | Draft |
|---|---|
| A change | written |
| Changed back to what is saved | removed |
| Saved, dropped, left with "Thoát, không lưu" | removed |
| Signed out | all removed |
| Session ended by itself | stays |

A draft that cannot be read counts as none.
