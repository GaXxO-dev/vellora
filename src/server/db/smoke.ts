import { eq } from "drizzle-orm";
import { createDatabase } from "./client";
import { catalogTemplates } from "./schema";

/** Test-only, read-only probe; the caller must enforce the test-build guard. */
export async function readTemplateFingerprint(binding: D1Database) {
  const rows = await createDatabase(binding)
    .select({ version: catalogTemplates.version, hash: catalogTemplates.contentHash })
    .from(catalogTemplates)
    .where(eq(catalogTemplates.version, "catalog-v1"))
    .limit(1);
  return rows[0] ?? null;
}
