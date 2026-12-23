# Implementation Plan: Paste to Save

**Branch**: `013-paste-to-save` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

## Summary

A button on the home screen sends the copied link to one endpoint that reads it with the existing lookups, saves the place and
stores the TikTok cover. Places show their latest meal photo or that cover. Sharing from Android is removed.

## Technical Context

Stack unchanged, no new dependency; one new table `place_pictures`; TikTok's picture host as an additional outside address.

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | A blacklisted match is shown with who and why before saving again. | Pass |
| II. Simple First | One endpoint over existing lookups; one table; an old feature leaves. | Pass |
| III. Go Behind Thin Routes | Logic in `internal/quickadd` and `internal/photos`. | Pass |
| IV. Zero Cost | No key, no paid picture source. | Pass |
| V. Meaningful Tests Only | Go tests with stand-ins for the outside; e2e per story. | Pass |
| VI. Private by Default | Session for everything; only TikTok's hosts are fetched. | Pass |

## Project Structure

```text
ent/schema/place_picture.go, ent/migrate/migrations/
internal/
├── quickadd/quickadd.go          # new: link → saved place
├── photos/{image,pictures}.go    # small version, cover download and storage
├── tiktoklink/{page,lookup,classify}.go   # cover address, tags and dishes from a name
├── places/picture.go             # address of a place's picture
└── api/{quickadd,photos,router}.go
components/quick-add/paste-button.tsx, components/places/{place-card,place-picture}.tsx
components/today/today-card.tsx, app/(app)/{page,place/page}.tsx
e2e/paste.spec.ts
removed: app/share, lib/share.ts, e2e/share.spec.ts, the share part of the service worker
```

## Complexity Tracking

No violations against constitution v1.1.0.
