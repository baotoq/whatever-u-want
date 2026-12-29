# API: Photos in Their Own Storage

No change. The endpoints of [feature 009](../../009-meal-photos/contracts/api.md) keep their addresses and answers.

## Environment

| Variable | Meaning |
|---|---|
| `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | the bucket's branch, with `storage:read` and `storage:write`. Without them photos stay in Postgres |
| `VERCEL_ENV` | set by Vercel; with `preview` the bucket is only read |
