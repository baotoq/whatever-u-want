# Quickstart: Share From Other Apps

How to prove the feature works. Contract: [contracts/share.md](./contracts/share.md). Model:
[data-model.md](./data-model.md). Setup is the same as
[feature 001](../001-places-management/quickstart.md). There is no new migration.

## Automated checks

```bash
pnpm go:vet
pnpm go:test
pnpm lint
pnpm exec tsc --noEmit
pnpm exec next build
pnpm test:e2e
```

- `e2e/share.spec.ts` posts shares through the service worker: a Maps share, a long social
  caption, plain text, the signed-out hand-over, and no `/share` request reaching the server
  (research R6).
- `next build` still lists 3 dynamic functions; `/share` is static.
- `/manifest.webmanifest` contains `share_target`.

## Local check without a phone

In the browser console of the app (service worker active, see feature 007):

```js
const f = new FormData();
f.append("text", "Phở Thìn\n13 Lò Đúc\nhttps://maps.app.goo.gl/abc");
location.href = (await fetch("/share", { method: "POST", body: f })).url;
```

Expected: "Thêm quán" with name "Phở Thìn", Maps link `https://maps.app.goo.gl/abc`, note
"13 Lò Đúc", and no `/share` request in the dev server log.

## Manual scenarios on an Android phone (after deploy, app installed to the home screen)

| # | Story | Steps | Expected |
|---|---|---|---|
| 1 | US1 | Share any link from Chrome | The app is in the share menu |
| 2 | US1 | Share 5 places from Google Maps | Each opens "Thêm quán" with the link and the name in under 3 s; feature 003 fills the district for TP.HCM and Đà Lạt |
| 3 | US1 | Share, then press back without saving | No new place in the list |
| 4 | US1 | Share a place already on the list | Duplicate warning under the name |
| 5 | US2 | Share a TikTok, an Instagram and a Facebook post | Link and caption in the note, name and Maps field empty; after typing a name and saving, the link in the note opens the post |
| 6 | US2 | Save a share with an empty name | "Nhập tên quán", other fields kept |
| 7 | US3 | Sign out, share a Maps place, enter the passcode | "Thêm quán" filled as in #2 |
| 8 | US3 | Sign out, share, wait or set `receivedAt` back 25 h in devtools, sign in | Empty "Thêm quán" or the list; nothing saved |
| 9 | Edge | Type a name in "Thêm quán", switch to Maps and share | Asked whether to replace; "Không" keeps the typed name |
| 10 | Edge | Share a screenshot only | The app is not in the share menu |
| 11 | Edge | iPhone | Nothing new; pasting links still works |
