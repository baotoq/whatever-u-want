# Quickstart: Map of Saved Places

1. `pnpm dev`. Save places with Maps links and one without; home screen → "Bản đồ".
2. All with a position are in view; the other one is listed below.
3. Tap a number: the map zooms in. Tap a pin, then its card, then go back: the map is where it was.
4. Block `tiles.openfreemap.org` in the browser: a message with "Thử lại", and the list below still shows.
5. Automated: `pnpm test:e2e` (`e2e/map.spec.ts`, with the map service stubbed).
