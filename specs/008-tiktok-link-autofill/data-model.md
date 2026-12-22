# Data Model: Fill a Place From a TikTok Link

**Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

**No schema change and no migration.** `lookup_quota` from 003 is reused as it is, one counter per partner for
Maps and TikTok together.

## TikTok link (in memory)

| Form | Example | Result |
|---|---|---|
| Short | `vt.tiktok.com/<code>`, `vm.tiktok.com/<code>`, `www.tiktok.com/t/<code>` | Followed, then read again |
| Post | `(www.\|m.)tiktok.com/@<user>/video/<id>` or `/photo/<id>` | Post ID, canonical link |
| Other TikTok page | profile, `/tag/`, `/music/`, `/search`, home | `not_a_post` |

`https` only, no user info, no port. ID: 1–20 digits. The canonical link has no query.

## Lookup result (not stored)

| Field | Rule |
|---|---|
| `link` | Canonical link once the ID is known, otherwise the link as found; `null` if there is none |
| `caption` | Lines of the caption, joined by line breaks, trimmed; `null` if not read or empty |
| `name` | Text after a pin that starts a line, up to " - ", " – ", ",", "\|" "(" or a house number; at most 120 characters; not a district, a city or an address label. Without one, the tagged location's name if it is a food place (R9). Otherwise `null` |
| `dishes` | Dishes in caption order, joined by ", "; at most 300 characters |
| `area` | The one district in the caption, else the tagged location's; in the spelling of an existing place; otherwise `null` |
| `areasFound` | The caption's districts when there are several and the tagged location does not decide; otherwise empty |
| `tags` | Names of **existing** tags only |
| `matches` | Same shape as 003's matches |
| `reason` | See the contract |

Only 📍 at the start of a line is a pin. In the real captions 📌 and 🏠 start ordinary sentences ("📌 Khám Phá Bún Bò
Huế Hương…"). Several 📍 lines with different names give no name.

## Built-in lists (embedded in the binary)

- `words.json`: `{ "tag": "lẩu", "words": ["lẩu", "hotpot"], "plain": ["lau"] }`. `words` follow the accent rule
  (R6); `plain` are the safe forms for text without accents. Covers the 10 starter tags.
- `dishes.json`: `{ "name": "lẩu bò", "tags": ["lẩu"] }`.
- Districts: names from `mapslink`, plus the inner districts of Hanoi.

An entry whose tag was renamed or deleted has no effect.

## Filling the form (client)

| Field | Filled when |
|---|---|
| name, dishes, area | Empty, or still exactly what the last lookup put there |
| note | Empty, only the link, or still what the last lookup put there → caption, line break, link; at most 1,000 characters with the link whole |
| note with other text | Only the link itself is replaced by its canonical form |
| tags | Added to the selection. A new lookup removes only tags the previous one added and nobody touched |

- A Maps lookup and a TikTok lookup can both run. Each remembers what it filled; a value from Maps wins for name
  and area, because it is the place itself and not a description.
- Editing a filled field removes its "từ link" mark and protects it.
- A result that arrives after saving, or for a link since replaced, is dropped.

## Duplicates

A place matches when `maps_url` or `note` holds the same post ID, it is not the place being edited, and it is not
removed or was removed within 30 days (003's `notHidden`). Blacklisted places are included, with who and why.
