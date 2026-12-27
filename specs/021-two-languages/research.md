# Research: Two Languages

No outside service and no new dependency; design decisions only.

## R1. Where the choice lives

**Decision**: on the phone, `wuw.locale` in `localStorage`.

- The pages are built once, and the service worker keeps one copy of each for offline use (feature 007). A language in the address or in a cookie
  would need every page twice.
- The price: a page is drawn in Vietnamese first and changes when the app starts.
- **Alternative**: with the partner on the server. One partner may use two phones differently, and the sign-in screen has no partner yet.

## R2. No library

**Decision**: a typed object per language and one hook.

- The Vietnamese file gives the type, so a text missing in English fails `tsc` and the build.
- Texts with values are functions: each language has its own word order and plurals.
- **Alternative**: a library for translations. Two languages in one app need no loading, no detection and no format of their own.

## R3. Which language first

**Decision**: Vietnamese, not the language of the phone, so nothing changes for a partner who does nothing.

## R4. Dates

**Decision**: `en-GB` for English, because it puts the day before the month as Vietnamese does. "3/4" then means the same on both phones.
