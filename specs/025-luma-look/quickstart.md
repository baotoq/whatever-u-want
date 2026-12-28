# Quickstart: One Look for the Whole App

1. `pnpm dev`. Go through all pages at 320 px, at 390 px and on a computer: nothing is cut off, everything to tap looks like a button.
2. With a mouse: the hand and a reaction on buttons, tags, filters, faces and photos.
3. Open a place with a tag and then its edit page: the tag has the same colour.
4. Automated: `pnpm test:e2e` (all; `e2e/tag-picker.spec.ts` checks the hand).
