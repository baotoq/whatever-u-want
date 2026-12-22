# Data Model: A Place Ready When the App Opens

**Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

## `daily_suggestions` (new)

| Column | Type | Rules |
|---|---|---|
| `id` | text, PK | Vietnam day, `YYYY-MM-DD` |
| `place_id` | uuid, nullable | FK to `places`; null when nothing is left |
| `turned_down` | json | `[{"placeId", "name", "by"}]` in order; the last one is shown |

Rows older than 7 days are deleted when a new day starts.

## `picks`: new column

| Column | Type | Rules |
|---|---|---|
| `outcome` | enum `pending`, `marked`, `kept`, `skipped` | New lock-ins `pending`; the migration sets existing ones to `skipped` (FR-014) |

Index on `outcome`, `picked_at`.

## States of the card

```text
pick today?  ── yes ─▶ "Hôm nay ăn …"
     │ no
suggestion?  ── yes ─▶ place + Chốt / Đổi
     │ no
all turned down? ─ yes ─▶ "Đổi hết rồi" + start over
     │ no
nothing
```

The line about yesterday is independent: shown while yesterday's final lock-in is `marked` or `kept`.
