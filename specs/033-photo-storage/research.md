# Research: Photos in Their Own Storage

Vendor pages read on 2026-12-29.

## R1. Which storage

**Decision**: Neon Object Storage.

- It is part of the Neon project in use: no new account, no card. Free: 5 GB per project, next to 1 GB for Postgres
  ([plans](https://neon.com/docs/introduction/plans)). The 5 GB of traffic a month are shared with Postgres, so traffic does not change.
- Available in AWS us-east-1, us-east-2, eu-central-1 and ap-southeast-1 ([overview](https://neon.com/docs/storage/overview)). **Not checked**: the region of
  the owner's project. Elsewhere the bucket cannot be created and the app stays as it is.
- The alternatives are in [feature 009](../009-meal-photos/research.md), R1.

## R2. The app serves the photos, not the bucket

**Decision**: the server reads the object and answers at the same address as before.

- A signed link would work for anyone who has it until it expires (FR-014 of feature 009).

## R3. When old photos move

**Decision**: when they are opened.

- **During the build**: rejected. The version still running reads `large` from the database, so it would show broken photos until the new one is live, and for
  good if that build fails.
- **A job**: the constitution has none in this phase.
- A photo nobody opens stays in the database, where it is safe. Scrolling through the history opens them all.
- Going back to a version before this feature would break the photos that have moved.

## R4. Deleting in two places

**Decision**: a trigger notes the ID of a deleted photo in `dropped_photos`, in the same transaction. After any request that can delete a photo, the server
deletes up to 20 of those from the bucket.

- A photo also goes with its meal through a foreign key, which the app does not see. The trigger does.
- When the bucket fails, the IDs stay for the next time. The photo no longer opens as soon as its row is gone.
- Neon keeps deleted objects in a branch's history ("soft-deletes"); how long is not documented.

## R5. Previews

**Decision**: with `VERCEL_ENV=preview` the bucket is only read.

- Neon's pages disagree on whether the Vercel integration sets the storage variables, and on whether a preview gets those of its own branch
  ([integration](https://neon.com/docs/guides/vercel-managed-integration), [manual](https://neon.com/docs/guides/vercel-manual)). A preview with the variables
  of production could delete real photos.

## R6. Restoring a backup

A Neon restore rolls back Postgres and leaves the bucket as it is ([buckets](https://neon.com/docs/storage/buckets)). Photos removed after the restored moment
then have a row but no file, and show the placeholder.
