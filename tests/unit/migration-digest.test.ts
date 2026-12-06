import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  assertMigrationReadiness,
  assertMigrationTarget,
  migrationDigest,
} from "@/server/db/migration-digest";

const directories: string[] = [];

async function fixture(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "vellora-migration-digest-"));
  directories.push(directory);
  return directory;
}

afterEach(async () => {
  await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true })));
});

describe("migration history digest", () => {
  it("resolves source aliases in a standalone Bun script", async () => {
    const result = spawnSync("bun", ["run", "scripts/migration-digest.ts"], { encoding: "utf8" });
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe(await migrationDigest("drizzle"));
  });

  it("is deterministic and covers filenames, order and exact bytes", async () => {
    const first = await fixture();
    const second = await fixture();
    await writeFile(join(first, "0002_b.sql"), "SELECT 2;\n");
    await writeFile(join(first, "0001_a.sql"), "SELECT 1;\n");
    await writeFile(join(second, "0001_a.sql"), "SELECT 1;\n");
    await writeFile(join(second, "0002_b.sql"), "SELECT 2;\n");
    const expected = await migrationDigest(first);
    expect(await migrationDigest(second)).toBe(expected);
    await writeFile(join(second, "0002_b.sql"), "SELECT 2;");
    expect(await migrationDigest(second)).not.toBe(expected);
    await writeFile(join(second, "0002_b.sql"), "SELECT 2;\n");
    await writeFile(join(second, "0003_c.sql"), "");
    expect(await migrationDigest(second)).not.toBe(expected);
  });

  it("rejects empty histories and SQL directories", async () => {
    const directory = await fixture();
    await expect(migrationDigest(directory)).rejects.toThrow();
    const { mkdir } = await import("node:fs/promises");
    await mkdir(join(directory, "0001_invalid.sql"));
    await expect(migrationDigest(directory)).rejects.toThrow();
  });

  it("fails closed for missing, malformed or mismatched approval", () => {
    const actual = "a".repeat(64);
    expect(() => assertMigrationReadiness(actual, actual)).not.toThrow();
    expect(() => assertMigrationReadiness(actual, "")).toThrow();
    expect(() => assertMigrationReadiness(actual, "b".repeat(64))).toThrow();
    expect(() => assertMigrationReadiness(actual, "A".repeat(64))).toThrow();
  });

  it("binds readiness evidence to both account and database", () => {
    expect(() => assertMigrationTarget("account", "database", "account", "database")).not.toThrow();
    expect(() => assertMigrationTarget("account", "database", "", "database")).toThrow();
    expect(() => assertMigrationTarget("account", "database", "other", "database")).toThrow();
    expect(() => assertMigrationTarget("account", "database", "account", "other")).toThrow();
  });
});
