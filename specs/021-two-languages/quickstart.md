# Quickstart: Two Languages

1. `pnpm dev`. On the sign-in screen tap "EN": it is in English. Sign in and reload: still English.
2. Type in "Add place" and tap "VI": the text stays, everything around it changes.
3. Leave a text out of `messages/en.tsx`: `pnpm exec tsc --noEmit` fails.
4. Automated: `pnpm test:e2e` (`e2e/language.spec.ts`; offline in `e2e/offline.spec.ts`).
