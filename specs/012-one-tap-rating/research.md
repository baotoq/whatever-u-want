# Research: One-Tap Rating

**Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

No outside service and no new dependency; design decisions only.

## R1. One row per partner and place

**Decision**: table `ratings`, unique on partner and place. It also remembers the meal the rating was given for and the value it
replaced, so "Không đi" can put the old one back (FR-007).

- Each partner's row is written on its own, so two taps at once cannot overwrite each other (FR-002).
- **Alternative**: ratings on the lock-in. Old places without a lock-in could not be rated, and "current opinion" would need a
  search through all meals.

## R2. Chances

**Decision**: the picker's whole numbers are doubled so that halving stays a whole number, then multiplied:

| | Recent | Normal | Long not picked |
|---|---|---|---|
| Base | 2 | 4 | 8 |
| Both "Ngon" | 4 | 8 | 16 |
| At least one "Dở" | 1 | 2 | 4 |

Unrated places keep the proportions of features 002 and 004. The home screen uses the same function, so nothing else changes.

## R3. Offer to blacklist

**Decision**: the answer to a rating is the place with both ratings. When both are "Dở" the app shows a message with "Chê luôn"
for a few seconds, only to the partner who just rated. Nothing is stored about the offer.

## R4. "Không đi" and undo

**Decision**: the existing undo answer of feature 011 also carries the ratings it removed and what they replaced.
