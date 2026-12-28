# Research: Regulars

No outside service and no new dependency; design decisions only.

## R1. By hand, not counted

**Decision**: a partner marks a regular.

- **Alternative**: the app counts, for example three meals in 90 days. Offered to the owner, who chose a button. Counting also needs every
  meal to be locked in, and it would take the mark away after a quiet month.

## R2. The third step, not a mark of its own

**Decision**: one switch, "Muốn thử", "Đã đi", "Quán quen".

- The first version (#2) was a separate button. A place could then be "Muốn thử" and a regular at once, which means nothing, and its card had two labels.
- The change (#20) also moved the places in that state to "Đã đi", including the status a rejected place returns to. Which ones they were is
  not kept, so undoing the migration does not bring it back.

## R3. A column next to the status

**Decision**: a boolean `regular`; the status stays `want_to_try`, `been_there` or `blacklisted`.

- Everything that asks "have they been there?" (features 004, 011, 016 and the filter "Đã đi") is right without a change.
- A rejected place keeps the mark in its row, so restoring brings it back without storing it elsewhere.
- **Alternative**: a fourth status. Each of those places in the code would need to know that it also means visited.

## R4. The filter adds up

**Decision**: "Quán quen" and the other statuses are joined with "or", and the rest with "and".

- The three stand in one row, and a place has only one of the labels, so "and" would always be empty or say nothing new.
- The first filter (#6) was a switch of its own, "Chỉ quán quen", which narrowed the other statuses. It went away with the separate button.
