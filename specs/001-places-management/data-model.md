# Data Model: Places Management

**Feature**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

All timestamps are `timestamptz` in UTC. "Key" columns hold the folded form described in
research R5 and are written by the application, never by the client.

## Partner

One of the two people allowed in. Rows are created by `cmd/partners`, never by the app.

| Field | Type | Rules |
|---|---|---|
| id | smallint | PK, `1` or `2` |
| display_name | text | 1–40 chars, unique |
| passcode_hash | text | Argon2id PHC string; never returned by any API; the two partners' passcodes must differ (checked by `cmd/partners`) |
| created_at | timestamptz | |

## SigninLock

A single row (`id = 1`) shared by every sign-in attempt, because a wrong passcode cannot be tied to
a partner (FR-002b).

| Field | Type | Rules |
|---|---|---|
| id | smallint | PK, always `1` |
| failed_attempts | smallint | ≥ 0, default 0 |
| first_failed_at | timestamptz? | start of the current 15-minute failure window |
| locked_until | timestamptz? | sign-in refused while `now() < locked_until` |

**Lockout rules** (FR-002b):
- Failure while `first_failed_at` is null or older than 15 minutes: `failed_attempts = 1`,
  `first_failed_at = now()`.
- Failure inside the window: `failed_attempts += 1`; when it reaches 5, `locked_until = now() + 15m`.
- Success: `failed_attempts = 0`, `first_failed_at = null`, `locked_until = null`.
- While locked, attempts are refused without checking the passcode and without changing counters.

## Session

| Field | Type | Rules |
|---|---|---|
| id | uuid (v7) | PK |
| partner_id | smallint | FK → Partner |
| token_hash | bytea | SHA-256 of the cookie token, unique |
| created_at | timestamptz | |
| last_seen_at | timestamptz | refreshed at most once per hour |
| expires_at | timestamptz | `last_seen_at + 30 days`; expired sessions are rejected |

When `last_seen_at` is refreshed, the cookie is re-issued with a fresh 30-day `Max-Age` so the
browser and server expiries move together. Sign-out deletes the row. Expired rows are deleted
lazily when they are looked up.

## Place

| Field | Type | Rules |
|---|---|---|
| id | uuid (v7) | PK |
| name | text | required, 1–120 chars after trim |
| name_key | text | folded `name`; indexed |
| dishes | text | optional, ≤ 300 chars |
| dishes_key | text | folded `dishes` |
| area | text | optional, ≤ 60 chars, trimmed |
| area_key | text | folded `area`; indexed |
| price_band | enum? | `under_100k`, `from_100k_to_200k`, `from_200k_to_500k`, `from_500k_to_1m`, `from_1m_to_2m`, `over_2m`; `over_500k` only on places saved before the three above it existed: still shown, no longer offered, and matched by a filter on any of the three |
| maps_url | text | optional, ≤ 2,000 chars, must be an `http`/`https` URL |
| note | text | optional, ≤ 1,000 chars |
| status | enum | `want_to_try` (default), `been_there`, `blacklisted` |
| created_by | smallint | FK → Partner |
| created_at | timestamptz | |
| updated_by | smallint | FK → Partner |
| updated_at | timestamptz | |
| removed_at | timestamptz? | set when removed |
| removed_by | smallint? | FK → Partner |

**Visibility** (FR-011, FR-020):
- *Active*: `removed_at IS NULL`. Default list also hides `status = blacklisted`.
- *Recently removed*: `removed_at > now() - 30 days`; restorable.
- *Hidden*: `removed_at <= now() - 30 days`; never shown or restorable in the app, never deleted.

**Duplicate check** (FR-009): any *active* or *recently removed* place with the same `name_key`.
Hidden places are ignored.

### Status transitions

```text
              mark been there
 want_to_try ─────────────────▶ been_there
      ▲  ◀───────────────────        │
      │      mark want to try        │
      │                              │
      │ blacklist          blacklist │
      ▼                              ▼
          ┌───────────────────────┐
          │      blacklisted      │──── restore ──▶ previous status
          └───────────────────────┘
```

- Blacklisting stores a `BlacklistEntry` with the previous status (FR-013).
- Restoring sets `status` to that entry's `previous_status` and closes the entry.
- Setting `blacklisted` through the plain status change is not allowed; it must go through
  blacklist so the who/when/why is always recorded.
- Removing and restoring a removed place does not change `status`.

## BlacklistEntry

History of blacklisting; kept forever, including after restore and after the place is hidden.

| Field | Type | Rules |
|---|---|---|
| id | uuid (v7) | PK |
| place_id | uuid | FK → Place |
| blacklisted_by | smallint | FK → Partner |
| blacklisted_at | timestamptz | |
| reason | text | optional, ≤ 500 chars |
| previous_status | enum | `want_to_try` or `been_there` |
| restored_by | smallint? | FK → Partner |
| restored_at | timestamptz? | |

Invariant: a place with `status = blacklisted` has exactly one entry with `restored_at IS NULL`;
any other place has none.

## Tag

| Field | Type | Rules |
|---|---|---|
| id | uuid (v7) | PK |
| name | text | 1–30 chars after trim |
| name_key | text | folded `name`; **unique** (FR-015) |
| created_at | timestamptz | |

Seeded by migration: cay, lẩu, nướng, nhật, hàn, việt, chay, cà phê, rẻ, hẹn hò (FR-017).
A second migration adds 20 more: thái, trung hoa, món âu, hải sản, buffet, ăn vặt, đồ ngọt, trà sữa, nhậu, ăn sáng, ăn khuya,
view đẹp, yên tĩnh, máy lạnh, ngoài trời, vỉa hè, sang trọng, gia đình, nhóm đông, dễ đậu xe.
A third one adds 8 popular foods: cơm, món nước, mì cay, bánh mì, gà rán, pizza, ốc, healthy.

**Rename and merge** (FR-016): renaming to a name whose `name_key` belongs to another tag is a
merge. Without explicit confirmation the API answers `409` with the target tag; with it, every
place of the source tag is re-linked to the target (no duplicate links) and the source is deleted,
in one transaction.

**Delete**: removes the tag and its links in one transaction, after confirmation in the UI, which
shows the usage count first.

## PlaceTag

| Field | Type | Rules |
|---|---|---|
| place_id | uuid | FK → Place, on delete cascade |
| tag_id | uuid | FK → Tag, on delete cascade |

Primary key `(place_id, tag_id)`.

## Relationships

```text
SigninLock (single row, no relations)
Partner 1 ──< Session
Partner 1 ──< Place (created_by, updated_by, removed_by)
Place   1 ──< BlacklistEntry >── 1 Partner (blacklisted_by, restored_by)
Place   >──< Tag  (through PlaceTag)
```
