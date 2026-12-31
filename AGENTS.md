<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## End-to-end tests must not be flaky

A test that fails now and then is a bug, in the test or in the app. Find the cause and fix it. Do not add retries, longer timeouts or `waitForTimeout`, and do not skip the test.

- **Toasts are on the page too.** A toast is a list item and repeats the name just saved. Look for rows from `page.getByRole("main")` or a named list, never `page.getByRole("listitem")` (ESLint refuses it).
- **Match short names exactly.** `{ name: "Sửa", exact: true }`, because a place called "Sửa món" matches `"Sửa"` as well.
- **All tests share one database.** Put `Date.now()` in the names a test creates, look only for those names, and do not count on the list being empty or on what other tests left behind.
- **Wait for what you check.** Use `await expect(locator)…` or `expect.poll(…)`. A bare `expect(await …)` reads once and may be too early; keep it for API answers and for values that are already final.
- **Wait for data, not for "loading" to be gone.** "Đang tải..." is also absent before the page has started, and `networkidle` says nothing about what is drawn.
- **The day can change.** Import `test` and `expect` from `./test`, not from Playwright: it starts no test in the last minute before midnight in Vietnam (ESLint refuses the other import). Give days relative to today with the helpers in `e2e/plan.ts`.
- **Random draws need room.** With the expected share, the limit should be at least 5 standard deviations away; raise the number of draws, not the limit.
- **A page made on the server shows before it reacts.** A button outside `AuthGate` stays disabled until `useHydrated()` is true, or an early tap is lost.
- **A new test runs 10 times before it is pushed:** `pnpm test:e2e e2e/<file>.spec.ts --repeat-each=10`.
