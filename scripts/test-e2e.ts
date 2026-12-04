import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { resolve } from "node:path";

// Each run owns only the directory returned by mkdtemp, never development state.
const root = resolve(".wrangler/e2e-runs");
await mkdir(root, { recursive: true });
const persist = await mkdtemp(`${root}/run-`);
const env = { ...process.env, CLOUDFLARE_ENV: undefined, VELLORA_E2E_PERSIST: persist };

function run(args: string[], extraEnv: Record<string, string | undefined> = {}) {
  const result = spawnSync(process.execPath, ["run", ...args], {
    stdio: "inherit",
    env: { ...env, ...extraEnv },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`E2E step failed: ${args[0]}`);
}

try {
  run(["astro", "build"]);
  run(["astro", "build"], { CLOUDFLARE_ENV: "test" });
  run([
    "wrangler",
    "d1",
    "migrations",
    "apply",
    "DB",
    "--env",
    "test",
    "--local",
    "--persist-to",
    persist,
  ]);
  run(["scripts/seed-e2e.ts"]);
  run(["playwright", "test"]);
} finally {
  await rm(persist, { recursive: true, force: true });
}
