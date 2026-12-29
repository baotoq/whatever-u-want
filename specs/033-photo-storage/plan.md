# Implementation Plan: Photos in Their Own Storage

**Branch**: `033-photo-storage` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

## Summary

The bytes of a meal photo go to a private bucket in Neon Object Storage; the row in `meal_photos` stays. `large` and `small` are empty for a photo in the
bucket. The app still serves every photo itself at `/api/photos/{id}`, so nothing changes for the phone.

## Technical Context

**Stack**: one new dependency, `aws-sdk-go-v2` (S3 client), CGO-free

**Storage**: bucket `photos`; `meal_photos.large` and `.small` become nullable; new table `dropped_photos` with a trigger

**External services**: Neon Object Storage, on the Neon project already in use

**Testing**: Go tests on Postgres with an in-process bucket; e2e in `e2e/meal-photo.spec.ts` with a stubbed bucket (constitution V)

**Constraints**: $0/month; the app works without the bucket

Design decisions: [research.md](./research.md).

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Both Partners Decide | Unchanged. | Pass |
| II. Simple First | A second backing service, asked for by the owner. | Amended in v1.3.0; see Complexity Tracking |
| III. Go Behind Thin Routes | Logic in `internal/photos`; versioned migration. | Pass |
| IV. Zero Cost | 5 GB free per project, no card. Capped at 4 GB. | Pass |
| V. Meaningful Tests Only | Move, fallback, removal and refusal on Postgres; the flow as e2e. | Pass |
| VI. Private by Default | Private bucket, keys from the environment, served only with a session. | Pass |

## Project Structure

```text
internal/platform/bucket/            # S3 client, nil when not set up; buckettest for tests
internal/photos/storage.go           # keys, move, purge
internal/photos/photos.go            # save and read
ent/schema/{meal_photo,dropped_photo}.go
ent/migrate/migrations/*_add_photo_bucket.*
e2e/bucket.ts                        # stub, started by the global setup
```

## Complexity Tracking

| Violation | Why | Simpler alternative |
|---|---|---|
| A second backing service in phase 1 | The owner asked for it, after hearing that the database has room for years. | Staying in Postgres: enough until about 4,800 photos |
