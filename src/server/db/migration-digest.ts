import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Hash an ordered migration history with length-prefixed UTF-8 filenames and
 * raw file bytes. Length prefixes prevent ambiguous filename/content boundaries.
 */
export async function migrationDigest(directory: string): Promise<string> {
  const entries = await readdir(directory, { withFileTypes: true });
  const migrations = entries.filter((entry) => entry.name.endsWith(".sql"));
  if (migrations.length === 0 || migrations.some((entry) => !entry.isFile())) {
    throw new Error("Migration history is empty or contains non-file SQL entries");
  }
  migrations.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const hash = createHash("sha256");
  hash.update("vellora-d1-migrations-v1\0");
  for (const migration of migrations) {
    const name = Buffer.from(migration.name, "utf8");
    const content = await readFile(join(directory, migration.name));
    const lengths = Buffer.alloc(16);
    lengths.writeBigUInt64BE(BigInt(name.length), 0);
    lengths.writeBigUInt64BE(BigInt(content.length), 8);
    hash.update(lengths).update(name).update(content);
  }
  return hash.digest("hex");
}

/** Approved evidence must come from outside the build artifact. */
export function assertMigrationReadiness(actual: string, approved: string): void {
  if (!/^[0-9a-f]{64}$/.test(actual) || !/^[0-9a-f]{64}$/.test(approved) || actual !== approved) {
    throw new Error("Migration readiness evidence is missing or does not match");
  }
}

export function assertMigrationTarget(
  account: string,
  database: string,
  readyAccount: string,
  readyDatabase: string,
): void {
  if (!account || !database || account !== readyAccount || database !== readyDatabase) {
    throw new Error("Migration readiness evidence targets another database");
  }
}
