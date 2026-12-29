---

description: "Task list for 033-photo-storage"
---

# Tasks: Photos in Their Own Storage

- [X] T001 internal/platform/bucket: S3 client, nil without the variables, read-only in previews
- [X] T002 ent/schema and the migration with its trigger (data-model.md)
- [X] T003 [US1] internal/photos: save to the bucket, fall back to the database, purge; with tests
- [X] T004 [US2] internal/photos: move a photo when it is opened; with tests
- [X] T005 e2e/meal-photo.spec.ts with a stubbed bucket, README, constitution v1.3.0
- [ ] T006 The owner creates the bucket (quickstart.md, "Turn it on")
- [ ] T007 In production, quickstart.md "Check" 1 to 3
