# Research: One Look for the Whole App

## R1. Which design system

**Decision**: [Luma](https://ui.shadcn.com/docs/changelog/2026-03-luma), a style of shadcn/ui: round shapes, soft shadows, more space, neutral colours.

- The app already used shadcn/ui in the style Nova. Only class names change; components, their behaviour and the dependencies stay.
- **Alternative**: Material 3 in orange. Built first as a trial and turned down by the owner because of the colour.
- **Alternative**: another component library. Every screen would have to be written again.

## R2. What comes from the registry and what is ours

**Decision**: `components/ui` is taken from the registry and changed only where this app needs it:

| File | Change |
|---|---|
| `button.tsx` | Icon buttons take a tap in 44 px around the smaller icon |
| `dialog.tsx`, `sheet.tsx` | The close button has a name in the chosen language |
| `chip.tsx` | New: a tag or filter that is a button |

A label (`Badge`) inside a `button` was used for tags before. It had no border, no reaction and only 28 px; `Chip` replaces it wherever a tag can be tapped.

## R3. The hand

Tailwind CSS 4 leaves the arrow on buttons. One rule in `app/globals.css` sets the hand for every enabled button, so no component has to think of it.

## R4. Colours of tags

A chosen tag was black in the form and light grey elsewhere. Light grey won, because most places show it that way. The filters keep black: chosen
and not chosen stand in one row there.
