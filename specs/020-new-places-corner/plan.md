# Implementation Plan: New Places This Week

**Branch**: `020-new-places-corner` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

A `reviewers` table holds the list. `GET /api/reviewers` also settles whose week it is, on the first read of the week. The screen
`/new-places` puts TikTok's creator embed on the page and reuses "Dán link".

## Technical Context

**Stack**: unchanged; no new dependency

**Storage**: new table `reviewers` (`handle` unique, `shown_week` = Monday in Vietnam, `added_by`, `added_at`)

**External services**: `https://www.tiktok.com/embed/@name`, loaded in a frame on this screen only

**Testing**: Go tests on Postgres; e2e in `e2e/new-places.spec.ts` with TikTok's page stubbed

**Constraints**: $0/month; TikTok's code stays out of the app's page

**Scale/Scope**: 2 users, at most 30 reviewers

Design decisions: [research.md](./research.md).

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Same reviewer for both; either edits the list; who added is recorded. | Pass |
| II. Simple First | No job; the week is settled on read. | Pass |
| III. Go Behind Thin Routes | Rules in `internal/reviewers`, link reading in `internal/tiktoklink`. | Pass |
| IV. Zero Cost | No key, no paid service. | Pass |
| V. Meaningful Tests Only | Link reading as a table, turns on Postgres, the flow as e2e. | Pass |
| VI. Private by Default | Session required; TikTok sees a visit to the embed, no data of the couple is sent. | Pass |

**After design**: pass, no violations.

## Project Structure

```text
ent/schema/reviewer.go, ent/migrate/migrations/20261227141336*
internal/
├── reviewers/reviewers.go        # list, add, remove, whose week
├── tiktoklink/profile.go         # name from a text or link
└── api/{reviewers,router}.go
app/(app)/new-places/page.tsx
components/reviewers/{creator-embed,new-places-link}.tsx
lib/reviewers.ts
e2e/new-places.spec.ts
```

## Complexity Tracking

No violations against constitution v1.2.0.
