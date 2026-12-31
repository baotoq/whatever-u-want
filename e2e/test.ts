import { execFileSync } from "node:child_process";
import { test as base } from "@playwright/test";
import { e2eDatabaseUrl } from "./env";

export * from "@playwright/test";

const dayMs = 86_400_000;
const vietnamMs = 7 * 3_600_000;
const longestTestMs = 60_000;

let lastDay: number | undefined;

// "Today" in the app is a day in Vietnam. No test runs across midnight there, and on a new day
// the meals of earlier tests are gone, so that none of them is suddenly the meal of yesterday.
export const test = base.extend<{ oneDay: void }>({
  oneDay: [
    async ({}, use) => {
      const left = dayMs - ((Date.now() + vietnamMs) % dayMs);
      if (left < longestTestMs) await new Promise((resolve) => setTimeout(resolve, left + 1000));
      const today = Math.floor((Date.now() + vietnamMs) / dayMs);
      if (today !== lastDay) {
        execFileSync("go", ["run", "./e2e/forgetmeals"], { env: { ...process.env, DATABASE_URL: e2eDatabaseUrl } });
        lastDay = today;
      }
      await use();
    },
    { auto: true, timeout: 2 * longestTestMs },
  ],
});
