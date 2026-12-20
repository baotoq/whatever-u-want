import { readFileSync, writeFileSync } from "node:fs";

const build = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) || Date.now().toString(36);
const template = readFileSync(new URL("./sw.template.js", import.meta.url), "utf8");
writeFileSync(new URL("../public/sw.js", import.meta.url), template.replace("__BUILD__", build));
console.log(`public/sw.js written for build ${build}`);
