import { defineConfig, devices } from "@playwright/test";
import { e2eDatabaseUrl, e2ePort } from "./e2e/env";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${e2ePort}`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"] },
      webServer: {
        command: `next dev --port ${e2ePort}`,
        url: `http://localhost:${e2ePort}/api/health`,
        reuseExistingServer: false,
        timeout: 180_000,
        env: { DATABASE_URL: e2eDatabaseUrl, DATABASE_URL_UNPOOLED: e2eDatabaseUrl, NEXT_DIST_DIR: ".next-e2e" },
      },
    },
  ],
});
