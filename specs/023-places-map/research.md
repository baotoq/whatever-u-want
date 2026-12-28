# Research: Map of Saved Places

## R1. Where the map comes from

**Decision**: [OpenFreeMap](https://openfreemap.org), style Positron.

- Free without limits, key or registration, so principle IV holds.
- Grey, so the pins stand out.
- It promises no availability. A failure leaves a message, "Thử lại" and the rest of the page.
- **Alternative**: Google Maps. It needs a key and a card on file.

## R2. What draws it

**Decision**: MapLibre GL JS, the client OpenFreeMap supports; it adds the required credits itself. It is loaded only on this page.

## R3. Pins

**Decision**: every pin is an HTML button, not part of a map layer.

- Buttons work with screen readers and in tests, and a couple has at most a few hundred places.
- Because of that, grouping is done in `lib/map.ts`: at each zoom, pins closer than 32 px become one with their number. Tapping it zooms in; when they are
  within 30 m of each other it lists them, because zooming would not part them.
- Names show only where they cover no pin and no other name.

## R4. What the map service learns

It sees the phone's address and the area being viewed. Names and notes are drawn by the app on top and never leave the phone for it. For the same reason
the phone's own position is not shown.
