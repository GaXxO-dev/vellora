const expectedCatalogHash = "407784a8f770d602ddb8ca8d4258145860458419b9de33780f19c3dfe4f9f326";

/** A bounded read-only readiness probe; never return provider errors to callers. */
export async function databaseReady(db: D1Database | undefined): Promise<boolean> {
  if (!db) return false;
  try {
    const schema = await db
      .prepare(
        "SELECT count(*) AS count FROM sqlite_schema WHERE type = 'table' AND name IN ('catalog_templates', 'workspaces', 'products', 'product_variants', 'categories', 'collections', 'product_categories', 'product_collections', 'attributes', 'attribute_values', 'variant_attributes', 'product_images', 'inventory')",
      )
      .first<{ count: number }>();
    const template = await db
      .prepare(
        "SELECT content_hash, content, payload_schema_version FROM catalog_templates WHERE version = ? AND length(CAST(content AS BLOB)) = 33985",
      )
      .bind("catalog-v1")
      .first<{ content_hash: string; content: string; payload_schema_version: number }>();
    if (
      schema?.count !== 13 ||
      template?.content_hash !== expectedCatalogHash ||
      template.payload_schema_version !== 1 ||
      typeof template.content !== "string"
    ) {
      return false;
    }
    const bytes = new TextEncoder().encode(template.content);
    if (bytes.length !== 33985) return false;
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    return (
      Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("") ===
      expectedCatalogHash
    );
  } catch {
    return false;
  }
}
