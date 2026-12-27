# Data Model: New Places This Week

## `reviewers`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | |
| `handle` | text, unique | TikTok user name in small letters: 2 to 24 of `a-z`, `0-9`, `_`, `.`, not ending in a dot |
| `shown_week` | text, default `''` | Monday of the last week it was shown, in Vietnam, as `2026-12-28`; empty: never |
| `added_by` | → `partners` | |
| `added_at` | timestamptz | |

At most 30 rows; checked when adding.

**This week's reviewer**: the one whose `shown_week` is this Monday. Without one, the smallest `shown_week` wins and is set to this Monday. Removing
deletes the row, so the next read chooses again.

Migration: `20261227141336_add_reviewers`. Videos are never stored.
