# Implementation Plan: Review Before Saving a Pasted Link

**Branch**: `035-review-before-save` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

## Summary

`POST /api/quick-add` is split into reading and saving. The card between them holds the draft; the server keeps no state.

## API

| Endpoint | Body | Success | Errors |
|---|---|---|---|
| `POST /api/quick-add/read` | `{"text": "<≤ 4000 chars>"}` | `200 <draft>` | `422`; `429 too_many_lookups` |
| `POST /api/quick-add/save` | `{"place": <as POST /api/places>, "cover": "", "keepTags": false}` | `201 <place>` | `422` |

```json
{"place": {"name": "…", "tags": []}, "guessedName": false, "cover": "", "suggestions": [], "matches": [], "reason": null}
```

`place` is `null` when `reason` is set. With `matches` it is still there, for "Vẫn thêm". `keepTags` closes the automatic tags of feature 014 for this place.

## Decisions

- **The draft goes back with the save**: reading twice would cost a second lookup and could give something else.
- **The card shows the cover from TikTok's address**: storing it first would leave pictures of places nobody saved.
- **Suggestions from the server**: they depend on the couple's tags and are tested there.

## Constitution Check

| Principle | Result |
|---|---|
| I. Both Partners Decide | Pass: who blacklisted a match is still shown first |
| II. Simple First | Pass: no table, no dependency |
| III. Go Behind Thin Routes | Pass: `internal/quickadd` |
| IV. Zero Cost | Pass |
| V. Meaningful Tests Only | Pass: Go tests on Postgres; `e2e/paste.spec.ts` |
| VI. Private by Default | Pass: session required; covers are downloaded from TikTok only |
