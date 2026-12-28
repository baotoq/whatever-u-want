# Data Model: Two Languages

No table changes.

| Where | What |
|---|---|
| `localStorage["wuw.locale"]` | `vi` or `en`; missing or anything else: `vi` |
| `messages/vi.tsx` | All texts; its type is `Messages` |
| `messages/en.tsx` | The same keys, checked against `Messages` |

What the couple typed (names, dishes, areas, notes, tags) has one form and is shown as it is. The choice stays after signing out.
