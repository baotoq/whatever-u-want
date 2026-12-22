# Research: A Place Ready When the App Opens

**Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

No outside service and no new dependency, so this records design decisions only.

## R1. One suggestion for both phones

**Decision**: one row per Vietnam day in a new table `daily_suggestions`: the place and the places turned down with who did
it. The first request of the day creates it; every change locks the row.

- Two taps at once are handled one after the other. "Đổi" names the place it turns down; if that is no longer the
  suggestion, nothing changes, so a place is not skipped twice (US2.2).
- "Chốt" locks the same row and does nothing when something is already locked in today (FR-004).
- **Alternative**: no table, a choice computed from the date. It would change whenever a place is added or edited, and could
  not remember what was turned down.

## R2. Choosing

**Decision**: the picker's own `Suggest` with no filter and the turned-down places excluded, so chances stay in one place.
A suggestion that was blacklisted or removed is replaced on the next read.

## R3. "Đã đi" without a job

**Decision**: before every signed-in request, one statement marks what is due: lock-ins from earlier days that were not
handled yet. Nobody can see an outdated status, because every read runs it first.

- Costs one short query per request, next to the one for the session. An index keeps it small.
- No memory in the process, so it is right with several processes and after a restart.
- **Alternatives**: a scheduled job (constitution II forbids it now); computing the status in every query (six places read
  it, including filters); a job in the process (Vercel stops it).

Each lock-in is handled once and remembers the outcome, so a partner's later change stays (FR-011):

| `outcome` | Meaning |
|---|---|
| `pending` | Not handled; its day is not over |
| `marked` | Was the day's final one and changed "Muốn thử" to "Đã đi" |
| `kept` | Was the final one; the status needed no change |
| `skipped` | Not the final one, or older than this feature |

"Final" means the same as "Chốt cuối" in the history: the last one of the day whose place is not removed.

## R4. "Không đi" and undo

**Decision**: it deletes the lock-in at once and answers with what was deleted; undo sends that back within the toast's few
seconds. Waiting before deleting would lose the tap when the app is closed.

- The status goes back only if this lock-in changed it, it is still "Đã đi", and no other lock-in marked the same place.
- A photo cannot be undone, so the app asks first when there is one.

## R5. Offline and layout

**Decision**: the stored list of feature 007 also carries today's card. It shows at once on opening and only when it is for
the current day. While loading without it, an empty card of the same height holds the space (FR-008).
