# Research: Branches of a Place

No outside service and no new dependency; design decisions only.

## R1. The first address stays on the place

**Decision**: a table for the further addresses only.

- Nothing that exists has to move: positions set by a partner, dropped estimates, areas filled in by the app and old copies of the app on a phone keep working.
- **Alternative**: move every address into the new table. Cleaner on paper, but it rewrites features 003, 010 and 014 and every row in production.

## R2. Saved with the place, all at once

**Decision**: the form sends the whole list, and the server replaces it. A branch whose link is the same keeps its position and its ID.

- A request without `branches` leaves them alone, so an older app on the other phone cannot delete them.
- **Alternative**: an endpoint per branch. Then "Lưu" and "Thoát, không lưu" would not cover them.

## R3. One place, many pins

**Decision**: the map shows a pin per branch; "Gần đây" shows the place once, at its closest branch.

- The map answers "where", so each address matters. The list answers "what is close", so the same place three times is noise.

## R4. Which link opens

**Decision**: ask when there is more than one address, except where the app itself chose the branch by distance (backups and the stop after the meal).
