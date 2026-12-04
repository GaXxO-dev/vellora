import { cp, mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

// Generate against disposable copies. Never modify the authoritative history.
await mkdir(".wrangler", { recursive: true });
const dir = await mkdtemp(resolve(".wrangler", "schema-check-"));
try {
  await cp("src/server/db/schema.ts", `${dir}/schema.ts`);
  await cp("drizzle", `${dir}/drizzle`, { recursive: true });
  const before = (await readdir(`${dir}/drizzle`)).sort().join("\n");
  await writeFile(
    `${dir}/drizzle.config.ts`,
    `import { defineConfig } from "drizzle-kit"; export default defineConfig({ dialect: "sqlite", schema: "./schema.ts", out: "./drizzle" });`,
  );
  const result = spawnSync(
    process.execPath,
    ["run", "drizzle-kit", "generate", "--config", `${dir}/drizzle.config.ts`],
    {
      cwd: dir,
      encoding: "utf8",
    },
  );
  if (result.status !== 0 || !result.stdout.includes("No schema changes")) {
    throw new Error(`Schema generation is not clean: ${result.stdout}\n${result.stderr}`);
  }
  const after = (await readdir(`${dir}/drizzle`)).sort().join("\n");
  if (before !== after) throw new Error("Schema generated an unexpected migration");
  console.log("Schema matches the migration snapshot.");
} finally {
  await rm(dir, { recursive: true });
}
