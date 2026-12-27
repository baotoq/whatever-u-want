# Implementation Plan: New Places This Week

**Branch**: `020-new-places-corner` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

A `reviewers` table holds the list. `GET /api/reviewers` also settles whose week it is, on the first read of the week. The screen
`/new-places` puts TikTok's creator embed on the page and reuses "Dán link".

## Technical Context

**Storage**: new table `reviewers` (`handle` unique, `shown_week` = Monday in Vietnam, `added_by`, `added_at`)

**External services**: `https://www.tiktok.com/embed/@name`, loaded in a frame on this screen only

**Testing**: Go tests on Postgres; e2e in `e2e/new-places.spec.ts` with TikTok's page stubbed

## Decisions

- **Creator embed**: [documented](https://developers.tiktok.com/docs/en/embed-creator-profiles), free, up to ten newest videos. Research API is
  for research institutions; Display API needs each creator's consent; scraping services are usage-billed and against principle IV.
- **The frame without `embed.js`**. The documented script only adds a frame with this same page. On 2026-12-27 the version TikTok served to
  the US asked for a file that does not exist, so nothing showed. Without the script no code of TikTok runs in the app's page. The frame's
  address and its messages (`height`, `link`) are not documented; if they change, the screen falls back to the link to the profile.
- **The week is stored**, not worked out from the date, so adding or removing somebody does not change this week's reviewer.

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Same reviewer for both; either edits the list; who added is recorded. | Pass |
| II. Simple First | No job; the week is settled on read. | Pass |
| III. Go Behind Thin Routes | Rules in `internal/reviewers`, link reading in `internal/tiktoklink`. | Pass |
| IV. Zero Cost | No key, no paid service. | Pass |
| V. Meaningful Tests Only | Link reading as a table, turns on Postgres, the flow as e2e. | Pass |
| VI. Private by Default | Session required; TikTok sees a visit to the embed, no data of the couple is sent. | Pass |
