import { execFileSync } from "node:child_process";
import { startBucket } from "./bucket";
import { e2eDatabaseUrl, partners } from "./env";

export default async function globalSetup() {
  const env = { ...process.env, DATABASE_URL: e2eDatabaseUrl, DATABASE_URL_UNPOOLED: e2eDatabaseUrl };
  const run = (args: string[], input?: string) =>
    execFileSync("go", args, { env, input, stdio: [input === undefined ? "inherit" : "pipe", "inherit", "inherit"] });

  run(["run", "./e2e/setupdb"]);
  run(["run", "./cmd/migrate", "up"]);
  for (const p of Object.values(partners)) {
    run(["run", "./cmd/partners", "set", String(p.slot), p.name], `${p.passcode}\n${p.passcode}\n`);
  }
  return startBucket();
}
