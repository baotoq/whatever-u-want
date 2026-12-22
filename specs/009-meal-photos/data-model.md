# Data Model: Meal Photos

**Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

## `meal_photos` (new)

| Column | Type | Rules |
|---|---|---|
| `id` | uuid, PK | New for every stored photo; the only thing in its address |
| `pick_id` | uuid, unique | FK to `picks`, `ON DELETE CASCADE` |
| `added_by` | int | FK to `partners` |
| `added_at` | timestamptz | |
| `large` | bytea | JPEG, longest side ≤ 1600 px, ≤ 600 KB |
| `small` | bytea | JPEG, longest side ≤ 320 px, ≤ 60 KB |
| `bytes` | int | Size of both, for the 750 MB cap |

`UNIQUE (pick_id)` gives "at most one photo per lock-in" (FR-002). One migration adds the table; nothing existing changes.

## States

```text
no photo ──add──▶ photo A ──replace──▶ photo B (A is gone)
   ▲                 │                    │
   └──── remove ─────┴────────────────────┘
lock-in deleted ⇒ photo deleted
place removed or blacklisted ⇒ photo stays
```

## Client only

- **Chosen photo**: the two shrunk versions and a preview, held in memory until sent, dropped or signed out. It
  outlives the history screen, because a failed sending can switch the app to offline and close that screen.
