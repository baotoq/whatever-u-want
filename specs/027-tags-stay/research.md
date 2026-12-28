# Research: Chosen Tags Stay

No outside service and no new dependency; design decisions only.

## R1. Only the x

**Decision**: the name of a chosen tag is plain text, the x a button of 36 px.

- Before #12 the x was cut off and hard to hit, so #12 made the whole tag the button. That made accidents more likely, and #14 took it back.
- **Alternative**: ask before taking a tag off. One more tap every time, for something that can be undone.

## R2. The delete key

**Decision**: it only edits text (#16).

- Taking off the last tag with it is common in such fields. #14 kept it for a single press and only ignored a held key; a press too many
  while correcting a typo still cost a tag.

## R3. Undo

**Decision**: one message at a time, 8 seconds, plus the tags taken off in front of the others.

- The message is over quickly; the second way stays as long as the form is open.
- Undo works on the tags as they are at that moment, so changes made in between stay.
