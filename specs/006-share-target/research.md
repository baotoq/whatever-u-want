# Research: Share From Other Apps

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

Sources: MDN, "share_target" manifest member (via Context7, `/mdn/content`); Next.js 16.5
`MetadataRoute.Manifest` type, which already declares `share_target`. No new dependency.

## R1. How the share arrives

**Decision** (owner, 2026-12-20, spec Clarifications): `POST`, answered on the device by the
service worker that feature 007 adds. Add to `app/manifest.ts`:

```ts
share_target: {
  action: "/share",
  method: "POST",
  enctype: "multipart/form-data",
  params: { title: "title", text: "text", url: "url" },
}
```

The service worker handles `fetch` events for `POST /share`: it reads `request.formData()`, writes
`{title, text, url, receivedAt}` as JSON to the Cache Storage entry `wuw-share` / `/__share`, and
answers with `Response.redirect("/share", 303)`. No network request is made, so the shared content
never reaches the server or any log (FR-015). No file params, so apps that share only images do
not offer this app (FR-003).

**Rationale**: With `GET` the shared text would sit in the request URL, which Vercel's request log
may keep. The owner chose to wait for feature 007's service worker rather than accept that.

**Alternatives considered**:

- `GET` to a static page: simplest, but the URL with the content reaches Vercel (rejected by the
  owner).
- A Go route for `POST /share`: the content would reach the server, the same concern.

**Dependency**: feature 007 must ship a service worker registered for scope `/` before this
feature. If the service worker is not yet active when a share arrives (for example right after
installing), the `POST` reaches Vercel and gets `405`; the risk is recorded in plan.md.

## R2. Turning shared content into form values

**Decision**: A pure function `parseShare({title, text, url})` in `lib/share.ts`:

1. Join `title`, `text` and `url` to find links (Android apps often put the link in `text` and leave `url` empty, and
   some send both with the same link); find links with the same pattern as feature 003's
   `Extract` (`https?://` up to whitespace, trailing punctuation trimmed), keep each once.
2. The first link that `looksLikeMapsLink` (feature 003) accepts becomes `mapsUrl`, unchanged
   (FR-004).
3. Name, only when there is a Maps link: the first line of the text before that link, trimmed;
   if that is empty, `title`. Used only if it contains a letter or digit (`\p{L}|\p{N}`) (FR-005).
4. Note: the rest of the text (title for non-Maps shares, text without the links and without the
   line used as name) first, then every link not used as `mapsUrl`, one per line (FR-006).
5. Limits from `lib/places.ts` (`limits.name` 120, `limits.note` 1000), measured in UTF-16 units
   like the form's own check (never fewer than the server's rune count) and cut on whole
   characters:
   the name is cut at 120; for the note, the text part is cut first (ending with "…"), links are
   never cut; if the links alone exceed 1000, trailing whole links are dropped. Returns
   `truncated: true` whenever anything was cut (FR-007).
6. Returns `noLink: true` when no link was found (FR-008).

**Rationale**: Assumption, to be checked by quickstart scenario 2: Google Maps on Android shares
the place name on the first line, often followed by the address, then the link. Taking only the first line keeps the address out of the name field;
the address lines stay in the note. This reads FR-005 ("the text before it") as "the first line
of it"; with feature 003 the name and district are then checked against the link anyway.

**Alternatives considered**: the whole text before the link as the name: puts the address in the
name and often exceeds 120 characters.

## R3. Keeping the share until the form uses it

**Decision**: `app/share/page.tsx`, a client page outside the signed-in layout, opened by the
service worker's redirect: it reads and deletes the `wuw-share` cache entry, stores
`{title, text, url, receivedAt}` in `localStorage` under `wuw.share`, and navigates with
`router.replace` to `/places/new?from=share`. `/places/new` reads and removes `wuw.share`, ignoring it when older than
24 hours, runs `parseShare` and opens the form with those values.

When not signed in, `AuthGate` sends `/places/new` to `/signin` as today and shows no place data
(FR-013). After a successful sign-in, the sign-in page goes to `/places/new?from=share` instead of
`/` when a `wuw.share` younger than 24 hours exists (FR-014, US3). A wrong passcode or a lockout
leaves the entry in place; after 24 hours it is ignored and removed on the next read.

**Rationale**: `localStorage` is on the device only and survives the app being closed while the
partner looks up the passcode. The page outside the gate moves the share out of the cache before
any redirect.

**As built**: "Thêm quán" reads `from=share` with `useSearchParams`, not `window.location`: during
an in-app navigation the address bar updates only after the new page renders, so
`window.location` still showed `/share`. The pending share is not removed when the form opens; it
is removed on save, when "Thêm quán" opens without `from=share`, or after 24 hours, so a page that
mounts twice still finds it. The draft is cleared a tick after the form unmounts, and a remount
cancels that.

**Alternatives considered**: carrying the content in the `/signin` URL: shows it in the address
and history, and the auth redirect would drop it.

## R4. An unsaved form when a share arrives (FR-012)

**Decision**: The "Thêm quán" page keeps a draft of its values in `sessionStorage`
(`wuw.place-draft`) while the partner types, and clears it on save and when the page unmounts
after an in-app navigation. The draft is read only when the page opens with `?from=share`: if it
is non-empty, a `Dialog` asks "Thay bằng nội dung vừa share?"; yes uses the share, no restores the
draft and drops the share. Opening "Thêm quán" any other way starts empty, as in feature 001. The
page reads `from` from `window.location.search` in an effect, not `useSearchParams`, so the page
needs no Suspense boundary to prerender.

**Rationale**: When Android hands a share to an app window that is already open, it loads a new
document in that window, which drops the form's in-memory values without unmounting cleanly; the
draft survives exactly that case, while in-app navigation clears it.
`sessionStorage` lives with that window and is gone when it closes. When Android opens a new
window instead, the old window keeps its form untouched and no question is needed.

## R5. Feature 003 on a shared Maps link (FR-009)

**Decision**: `PlaceForm` runs the Maps lookup once on mount when it is a new place (no
`placeId`) and the initial `mapsUrl` looks like a Maps link, exactly as if it had been pasted. The
name from the share counts as typed by the partner, so `applyLookup` does not replace it; the
district still fills an empty area.

Also fix: the duplicate-name check is disabled while the name equals the initial name, which was
meant for editing. For a new place it must run for a prefilled name too (US1 scenario 5).

## R6. Tests

**Decision**: No JavaScript unit-test runner exists, and adding one is a new dependency (security
rule: ask first). Cover `parseShare` and the flows with one Playwright file, `e2e/share.spec.ts`,
that sends a `multipart/form-data` `POST /share` from the page with `fetch`, so the registered
service worker answers it as for a real share, then follows the redirect (Playwright cannot use the
Android share sheet):

- Maps share text ("name\naddress\nlink" with a full Maps link, so feature 003 needs no network):
  name is the first line, `mapsUrl` the link, the address in the note; nothing is saved until
  "Lưu quán".
- TikTok share with a long caption over 1,000 characters and its link: name and Maps field empty,
  note ends with the whole link, the "shortened" message is shown.
- Plain text without a link: note holds it, "no link" message.
- Signed out: a share leads to the sign-in screen without place data; after signing in the form
  is filled.
- No request to `/share` reaches the server (checked with Playwright's request listener).

**Rationale**: Constitution V: the parsing rules and the sign-in hand-over are the new logic. The
real Android share sheet is checked by hand (quickstart).
