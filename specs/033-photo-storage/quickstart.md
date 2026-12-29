# Quickstart: Photos in Their Own Storage

## Turn it on

1. Vercel → Storage → the database → **Open in Neon** → the production branch → **Object storage** → **Create bucket**: name `photos`, **Private**.
2. Vercel → the project → Settings → Environment Variables: check for the four `AWS_…` variables. If they are missing, copy them from Neon → **Connect** →
   **Storage** → **Parameters only**, for **Production** only.
3. Redeploy.

## Check

1. Add a photo to a meal: in Neon the bucket has a folder `meals/…` with two files.
2. Open an old photo in the history: it shows, and a folder for it appears.
3. Remove a photo: its folder is gone.
4. Automated: `pnpm go:test`, `pnpm test:e2e` (`e2e/meal-photo.spec.ts`).
