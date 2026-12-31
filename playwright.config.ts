import { defineConfig, devices } from "@playwright/test";
import { e2eBucket, e2eDatabaseUrl, e2eOfflinePort, e2ePort } from "./e2e/env";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: "list",
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${e2ePort}`,
    timezoneId: "Asia/Ho_Chi_Minh",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "mobile-chromium",
      testIgnore: /offline\.spec\.ts/,
      use: { ...devices["Pixel 7"] },
      webServer: {
        command: `next dev --port ${e2ePort}`,
        url: `http://localhost:${e2ePort}/api/health`,
        reuseExistingServer: false,
        timeout: 180_000,
        env: {
          DATABASE_URL: e2eDatabaseUrl,
          DATABASE_URL_UNPOOLED: e2eDatabaseUrl,
          NEXT_DIST_DIR: ".next-e2e",
          ...e2eBucket,
        },
      },
    },
    {
      name: "production",
      testMatch: /offline\.spec\.ts/,
      use: { ...devices["Pixel 7"], baseURL: `http://localhost:${e2eOfflinePort}`, serviceWorkers: "allow" },
      webServer: {
        command: `node scripts/build-sw.mjs && next build && next start --port ${e2eOfflinePort}`,
        url: `http://localhost:${e2eOfflinePort}/api/health`,
        reuseExistingServer: false,
        timeout: 300_000,
        env: {
          DATABASE_URL: e2eDatabaseUrl,
          DATABASE_URL_UNPOOLED: e2eDatabaseUrl,
          NEXT_DIST_DIR: ".next-e2e-offline",
        },
      },
    },
  ],
});
