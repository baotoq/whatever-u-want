# Research: Unsaved Text Is Not Lost

No outside service and no new dependency; design decisions only.

## R1. Ask for a tap, keep after a swipe

**Decision**: two ways, because a page can only stop one of them.

- A swipe back is done by the browser. A page can add an entry to its history to catch it, but that is the kind of loop feature 030 removed.
- `beforeunload` is not used: a reload is covered by the draft.

## R2. Catching the tap

**Decision**: one listener for clicks on the window, before React sees them. Links count as leaving; buttons that leave carry `data-leaves`.

- After "Thoát, không lưu" the same element is clicked again, so the guard does not have to know where it leads.
- **Alternative**: a question in every link and button. Each new one could forget it.

## R3. Noticing the swipe

**Decision**: when the form is removed from the page while something is unsaved, the way back is offered.

- `popstate` came too late in trials: the form was already gone.

## R4. Putting back only what changed

**Decision**: the draft holds what the form started with and what it holds now. On opening, only fields that differ between the two are put on
top of the place as it is now; for tags, the ones added and taken off.

- **Alternative**: put back the whole form. It would undo what the other partner changed meanwhile.
- The place behind a Maps link and its position are kept too, because they are not visible in a field.
