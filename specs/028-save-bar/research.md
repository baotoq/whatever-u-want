# Research: The Save Button Stays on the Screen

## R1. Staying at the bottom

**Decision**: `position: sticky` at the end of the form.

- It takes its place in the form, so the last field is never hidden behind it, and a short form has no gap.
- **Alternative**: `position: fixed`. It needs an empty space of the right height at the end.
- **Alternative**: a button in the header. It is far from the thumb.

## R2. Above the keyboard

**Decision**: follow `window.visualViewport` and move the bar up by what the keyboard covers.

- iPhones lay the keyboard over the page without making it smaller, so "bottom of the page" is behind it. `visualViewport` reports the part that can be seen.
- After the keyboard closes, iOS 26 can keep reporting an offset. So the bar is moved only while the visible part is more than 100 px shorter than the window.
- Zooming also makes the visible part smaller; the bar is not moved then.

## R3. A form that grows

The tags load after the form, and the bar then has another place. It is worked out again when the size of the form changes, not only on
scrolling (#19). The test had the same gap: it measured the page before the tags were there.
