# Implementation Plan: Save a Place from the Share Button

**Branch**: `018-save-from-share` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

## Summary

An Apple shortcut sends what was shared to `POST /api/share` with a key that belongs to one partner. The endpoint saves the link with the code of
"Dán link" and answers with one sentence, which the shortcut shows. A page in the app makes the key and offers the shortcut.

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: new table `share_keys`, at most two rows

**External services**: none new at run time; Apple signs the shortcut once, when it is built

**Testing**: Go tests on Postgres; e2e in `e2e/share.spec.ts` (constitution V). The shortcut itself runs on iPhones only and is checked by hand

**Constraints**: $0/month; the shortcut must not need updates

**Scale/Scope**: 2 users, a few links a week

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Each has a key; the place shows who added it. | Pass |
| II. Simple First | One table, one endpoint; the saving is the code of feature 013. | Pass |
| III. Go Behind Thin Routes | Handlers behind the catch-all, keys in `internal/auth`, answers in `internal/quickadd`, versioned migration. | Pass |
| IV. Zero Cost | Phím tắt comes with every iPhone. | Pass |
| V. Meaningful Tests Only | Keys on Postgres, answers as a table, the flow as e2e. | Pass |
| VI. Private by Default | The key stands for a signed-in partner, is stored as a hash and only saves places; the shortcut contains none. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
ent/schema/{share_key,partner}.go, ent/migrate/migrations/
internal/
├── auth/sharekeys.go             # make, read, drop, whose key
├── quickadd/answer.go            # one sentence per result
├── platform/httpx/json.go        # plain text answers
└── api/{share,quickadd,router}.go
app/(app)/share/page.tsx, components/share/share-hint.tsx, components/quick-add/paste-button.tsx
lib/{share-key,query-keys}.ts
scripts/build-shortcut.mjs, public/luu-quan.shortcut
e2e/share.spec.ts
```

## Risks

| Risk | Mitigation |
|---|---|
| The shortcut behaves differently on a real iPhone | Only three actions; checked by hand after deploy |
| Vercel asks for a browser (R5) | The place can still be saved with "Dán link" |
| A key leaks | It only adds places; "Tắt" ends it |

## Complexity Tracking

No violations against constitution v1.2.0.
