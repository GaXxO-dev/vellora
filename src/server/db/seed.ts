import { serializeTemplate } from "../../modules/catalog/template";

/** Snapshot immutability is an application safeguard, not provider access control. */
export async function seedCatalogTemplate(db: D1Database, version: string, value: unknown) {
  const snapshot = await serializeTemplate(value);
  const find = () =>
    db
      .prepare(
        "SELECT content_hash, content, payload_schema_version FROM catalog_templates WHERE version = ?",
      )
      .bind(version)
      .first<{ content_hash: string; content: string; payload_schema_version: number }>();
  const existing = await find();
  if (existing) {
    if (
      existing.content_hash !== snapshot.hash ||
      existing.content !== snapshot.content ||
      existing.payload_schema_version !== 1
    ) {
      throw new Error("Catalog template version conflicts with existing content");
    }
    return snapshot;
  }
  try {
    await db
      .prepare(
        "INSERT INTO catalog_templates (version, payload_schema_version, content, content_hash, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .bind(version, 1, snapshot.content, snapshot.hash, 0)
      .run();
  } catch (error) {
    // A competing identical insert may have won after our first read. Do not
    // treat other database failures or a conflicting version as success.
    const winner = await find();
    if (!winner) throw error;
    if (
      winner.content_hash !== snapshot.hash ||
      winner.content !== snapshot.content ||
      winner.payload_schema_version !== 1
    ) {
      throw new Error("Catalog template version conflicts with existing content", { cause: error });
    }
  }
  return snapshot;
}
