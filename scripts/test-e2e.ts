import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { previewKvProbeKey, previewKvProbeValue } from "../src/server/preview-kv-probe";

// Each run owns only the directory returned by mkdtemp, never development state.
const root = resolve(".wrangler/e2e-runs");
await mkdir(root, { recursive: true });
const persist = await mkdtemp(`${root}/run-`);
const probeId = randomUUID();
const expiringProbeId = randomUUID();
const env = {
  ...process.env,
  CLOUDFLARE_ENV: undefined,
  VELLORA_PREVIEW_KV_PROBE: undefined,
  VELLORA_PREVIEW_KV_PROBE_EXPIRES: undefined,
  VELLORA_PREVIEW_KV_PROBE_ID: undefined,
  VELLORA_E2E_PERSIST: persist,
};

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
  run(["astro", "build", "--outDir", `${persist}/probe-dist`], {
    VELLORA_PREVIEW_KV_PROBE: "1",
    VELLORA_PREVIEW_KV_PROBE_EXPIRES: String(Date.now() + 60 * 60 * 1000),
    VELLORA_PREVIEW_KV_PROBE_ID: probeId,
  });
  run(["astro", "build", "--outDir", `${persist}/expiry-dist`], {
    VELLORA_PREVIEW_KV_PROBE: "1",
    VELLORA_PREVIEW_KV_PROBE_EXPIRES: String(Date.now() + 10_000),
    VELLORA_PREVIEW_KV_PROBE_ID: expiringProbeId,
  });
  run([
    "wrangler",
    "kv",
    "key",
    "put",
    previewKvProbeKey(probeId),
    previewKvProbeValue(probeId),
    "--binding",
    "SESSION",
    "--local",
    "--persist-to",
    `${persist}/probe-kv`,
    "--config",
    `${persist}/probe-dist/server/wrangler.json`,
  ]);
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
