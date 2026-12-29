# Data Model: Photos in Their Own Storage

## `meal_photos`

| Column | Change |
|---|---|
| `large`, `small` | nullable; both empty when the photo is in the bucket |
| `bytes` | unchanged: the size of both, for the limits |

## New table `dropped_photos`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | a photo deleted from `meal_photos` that is still in the bucket |

Filled by the trigger `note_dropped_photo`.

## Bucket `photos` (private)

`meals/<photo id>/large.jpg` and `meals/<photo id>/small.jpg`. An object is never overwritten with other content: every photo has its own ID.
