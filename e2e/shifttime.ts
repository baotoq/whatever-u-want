import { execFileSync } from "node:child_process";
import { e2eDatabaseUrl } from "./env";

export function shiftBack(what: "place" | "pick" | "plan" | "turndown" | "untidied", id: string, days: number) {
  execFileSync("go", ["run", "./e2e/shifttime", what, id, String(days)], {
    env: { ...process.env, DATABASE_URL: e2eDatabaseUrl },
  });
}
