/// <reference types="@cloudflare/vitest-plugin/types" />
import { applyD1Migrations, type D1Migration } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createDatabase } from "@/server/db/client";
import { sql } from "drizzle-orm";
import { catalogTemplateV1 } from "@/modules/catalog/template-v1";
import { seedCatalogTemplate } from "@/server/db/seed";
import {
  createProduct,
  deleteProduct,
  listProducts,
  updateProduct,
} from "@/modules/catalog/repository";

const migrations = (env as typeof env & { TEST_MIGRATIONS: D1Migration[] }).TEST_MIGRATIONS;
const db = env.DB;
if (!db) throw new Error("The test D1 binding is required");

describe("local D1 migration foundation", () => {
  it("applies and repeats the reviewed migrations with integrity", async () => {
    await applyD1Migrations(db, migrations);
    await applyD1Migrations(db, migrations);
    const records = await db.prepare("SELECT name FROM d1_migrations ORDER BY name").all();
    expect(records.results).toHaveLength(migrations.length);
    expect((await db.prepare("PRAGMA foreign_key_check").all()).results).toEqual([]);
    const result = await createDatabase(db).get<{ value: number }>(sql`SELECT 1 AS value`);
    expect(result?.value).toBe(1);
  });

  it("rejects snapshot update, delete, and replacement", async () => {
    await applyD1Migrations(db, migrations);
    const insert = db.prepare(
      "INSERT INTO catalog_templates (version, payload_schema_version, content, content_hash, created_at) VALUES (?, ?, ?, ?, ?)",
    );
    await insert.bind("v1", 1, "{}", "hash", 0).run();
    await expect(
      db.prepare("UPDATE catalog_templates SET content = '{}' WHERE version = 'v1'").run(),
    ).rejects.toThrow();
    await expect(
      db.prepare("DELETE FROM catalog_templates WHERE version = 'v1'").run(),
    ).rejects.toThrow();
    await expect(
      db
        .prepare("INSERT OR REPLACE INTO catalog_templates VALUES (?, ?, ?, ?, ?)")
        .bind("v1", 1, "{}", "hash", 0)
        .run(),
    ).rejects.toThrow();
  });

  it("rolls back failed batches but does not fail on a zero-row update", async () => {
    await applyD1Migrations(db, migrations);
    const insert = db
      .prepare("INSERT INTO catalog_templates VALUES (?, ?, ?, ?, ?)")
      .bind("v2", 1, "{}", "hash", 0);
    await expect(
      db.batch([insert, db.prepare("INSERT INTO inventory (id) VALUES ('bad')")]),
    ).rejects.toThrow();
    expect(
      await db
        .prepare("SELECT version FROM catalog_templates WHERE version = ?")
        .bind("v2")
        .first(),
    ).toBeNull();
    const results = await db.batch([
      db.prepare("UPDATE workspaces SET status = 'active' WHERE id = 'missing'"),
      db
        .prepare("INSERT INTO catalog_templates VALUES (?, ?, ?, ?, ?)")
        .bind("v2", 1, "{}", "hash", 0),
    ]);
    expect(results[0].meta.changes).toBe(0);
    expect(
      await db
        .prepare("SELECT version FROM catalog_templates WHERE version = ?")
        .bind("v2")
        .first(),
    ).not.toBeNull();
  });

  it("repeats deterministic seed and rejects changing an existing version", async () => {
    await applyD1Migrations(db, migrations);
    await db
      .prepare(
        "INSERT INTO workspaces (id,status,expires_at,last_active_at,created_at,updated_at) VALUES ('10000000-0000-4000-8000-000000000003','active',1,1,1,1)",
      )
      .run();
    await db
      .prepare(
        "INSERT INTO products (id,workspace_id,slug,name,description,status,created_at,updated_at) VALUES ('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000003','custom','Custom','Mutable','draft',1,1)",
      )
      .run();
    const first = await seedCatalogTemplate(db, "catalog-v1", catalogTemplateV1);
    expect(await seedCatalogTemplate(db, "catalog-v1", catalogTemplateV1)).toEqual(first);
    await applyD1Migrations(db, migrations);
    expect(
      await db
        .prepare("SELECT id FROM workspaces WHERE id = '10000000-0000-4000-8000-000000000003'")
        .first(),
    ).not.toBeNull();
    expect(
      await db.prepare("SELECT name, status FROM products WHERE slug = 'custom'").first(),
    ).toEqual({ name: "Custom", status: "draft" });
    expect(first.size).toBeLessThan(256 * 1024);
    await expect(
      seedCatalogTemplate(db, "catalog-v1", {
        ...catalogTemplateV1,
        products: catalogTemplateV1.products.slice(0, 1),
      }),
    ).rejects.toThrow(/conflicts/);
    const [product, ...rest] = catalogTemplateV1.products;
    const [variant, ...variants] = product.variants;
    await expect(
      seedCatalogTemplate(db, "invalid-bounds", {
        ...catalogTemplateV1,
        products: [
          { ...product, variants: [{ ...variant, stock: 2147483648 }, ...variants] },
          ...rest,
        ],
      }),
    ).rejects.toThrow();
    expect(
      await db
        .prepare("SELECT version FROM catalog_templates WHERE version = 'invalid-bounds'")
        .first(),
    ).toBeNull();
  });

  it("isolates repository reads and writes across trusted contexts", async () => {
    await applyD1Migrations(db, migrations);
    const a = "10000000-0000-4000-8000-000000000001";
    const b = "10000000-0000-4000-8000-000000000002";
    for (const id of [a, b]) {
      await db
        .prepare(
          "INSERT INTO workspaces (id,status,expires_at,last_active_at,created_at,updated_at) VALUES (?, 'active', 1, 1, 1, 1)",
        )
        .bind(id)
        .run();
    }
    const database = createDatabase(db);
    const first = { db: database, workspaceId: a };
    const second = { db: database, workspaceId: b };
    const data = {
      slug: "mesa",
      name: "Mesa",
      description: "Mesa de roble",
      status: "draft" as const,
    };
    const supplied = {
      ...data,
      name: " Mesa ",
      workspaceId: b,
      id: "attacker-controlled",
      createdAt: 1,
    };
    const id = await createProduct(first, supplied);
    const created = (await listProducts(first))[0];
    expect(created).toMatchObject({ id, workspaceId: a, name: "Mesa" });
    expect(created.createdAt).not.toBe(1);
    await createProduct(second, data);
    expect(await listProducts(first)).toHaveLength(1);
    expect((await updateProduct(second, id, data)).meta.changes).toBe(0);
    expect((await deleteProduct(second, id)).meta.changes).toBe(0);
    await expect(updateProduct(first, id, { ...data, slug: "Invalid slug" })).rejects.toThrow();
    await updateProduct(first, id, { ...supplied, name: " Updated " });
    expect((await listProducts(first))[0]).toMatchObject({
      id,
      workspaceId: a,
      name: "Updated",
      createdAt: created.createdAt,
    });
    expect(await listProducts(first)).toHaveLength(1);
    await expect(listProducts({ ...first, workspaceId: "invalid" })).rejects.toThrow();
    await expect(
      listProducts(undefined as unknown as Parameters<typeof listProducts>[0]),
    ).rejects.toThrow(/context/);
    const missing = undefined as unknown as Parameters<typeof listProducts>[0];
    await expect(createProduct(missing, data)).rejects.toThrow(/context/);
    await expect(updateProduct(missing, id, data)).rejects.toThrow(/context/);
    await expect(deleteProduct(missing, id)).rejects.toThrow(/context/);
    await expect(createProduct(first, { ...data, slug: "Invalid slug" })).rejects.toThrow();
    expect((await listProducts(first))[0].id).toBe(id);
  });

  it("enforces scoped references, SQL storage types, and acyclic categories", async () => {
    await applyD1Migrations(db, migrations);
    for (const id of [
      "60000000-0000-4000-8000-000000000001",
      "60000000-0000-4000-8000-000000000002",
    ]) {
      await db
        .prepare(
          "INSERT INTO workspaces (id,status,expires_at,last_active_at,created_at,updated_at) VALUES (?, 'active', 1, 1, 1, 1)",
        )
        .bind(id)
        .run();
    }
    const product = (id: string, workspace: string, slug: string) =>
      db
        .prepare(
          "INSERT INTO products (id,workspace_id,slug,name,description,status,created_at,updated_at) VALUES (?,?,?,?,?,'published',1,1)",
        )
        .bind(id, workspace, slug, "Mesa", "Mesa de roble");
    await product(
      "60000000-0000-4000-8000-000000000003",
      "60000000-0000-4000-8000-000000000001",
      "mesa",
    ).run();
    await product(
      "60000000-0000-4000-8000-000000000004",
      "60000000-0000-4000-8000-000000000002",
      "mesa",
    ).run();
    await expect(
      product(
        "60000000-0000-4000-8000-000000000005",
        "60000000-0000-4000-8000-000000000001",
        "mesa",
      ).run(),
    ).rejects.toThrow();
    await expect(
      product(
        "60000000-0000-4000-8000-000000000005",
        "60000000-0000-4000-8000-000000000001",
        "Invalid slug",
      ).run(),
    ).rejects.toThrow();
    const variant = (id: string, workspace: string, parent: string, sku: string, price: unknown) =>
      db
        .prepare(
          "INSERT INTO product_variants (id,workspace_id,product_id,sku,title,price_cents,created_at,updated_at) VALUES (?,?,?,?,?,?,1,1)",
        )
        .bind(id, workspace, parent, sku, "Natural", price);
    await variant(
      "60000000-0000-4000-8000-000000000006",
      "60000000-0000-4000-8000-000000000001",
      "60000000-0000-4000-8000-000000000003",
      "SKU",
      100,
    ).run();
    await variant(
      "60000000-0000-4000-8000-000000000007",
      "60000000-0000-4000-8000-000000000002",
      "60000000-0000-4000-8000-000000000004",
      "SKU",
      100,
    ).run();
    await expect(
      variant(
        "60000000-0000-4000-8000-000000000008",
        "60000000-0000-4000-8000-000000000001",
        "60000000-0000-4000-8000-000000000004",
        "OTHER",
        100,
      ).run(),
    ).rejects.toThrow();
    await expect(
      variant(
        "60000000-0000-4000-8000-000000000008",
        "60000000-0000-4000-8000-000000000001",
        "60000000-0000-4000-8000-000000000003",
        "SKU",
        100,
      ).run(),
    ).rejects.toThrow();
    await expect(
      variant(
        "60000000-0000-4000-8000-000000000008",
        "60000000-0000-4000-8000-000000000001",
        "60000000-0000-4000-8000-000000000003",
        "lowercase",
        100,
      ).run(),
    ).rejects.toThrow();
    await expect(
      variant(
        "60000000-0000-4000-8000-000000000008",
        "60000000-0000-4000-8000-000000000001",
        "60000000-0000-4000-8000-000000000003",
        "OTHER",
        1.5,
      ).run(),
    ).rejects.toThrow();
    await expect(
      db
        .prepare(
          "UPDATE product_variants SET width_mm = 0 WHERE id = '60000000-0000-4000-8000-000000000006'",
        )
        .run(),
    ).rejects.toThrow();
    await expect(
      db
        .prepare(
          "UPDATE products SET status = 'available' WHERE id = '60000000-0000-4000-8000-000000000003'",
        )
        .run(),
    ).rejects.toThrow();
    await expect(
      db
        .prepare(
          "UPDATE products SET status = NULL WHERE id = '60000000-0000-4000-8000-000000000003'",
        )
        .run(),
    ).rejects.toThrow();
    await expect(
      db
        .prepare(
          "INSERT INTO inventory (id,workspace_id,variant_id,on_hand,reserved,created_at,updated_at) VALUES ('60000000-0000-4000-8000-000000000009','60000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000006',1,2,1,1)",
        )
        .run(),
    ).rejects.toThrow();
    await db
      .prepare(
        "INSERT INTO attributes (id,workspace_id,code,name,created_at,updated_at) VALUES ('60000000-0000-4000-8000-00000000000a','60000000-0000-4000-8000-000000000001','color','Color',1,1)",
      )
      .run();
    await db
      .prepare(
        "INSERT INTO attributes (id,workspace_id,code,name,created_at,updated_at) VALUES ('60000000-0000-4000-8000-00000000000b','60000000-0000-4000-8000-000000000001','finish','Finish',1,1)",
      )
      .run();
    await db
      .prepare(
        "INSERT INTO attribute_values (id,workspace_id,attribute_id,value,created_at,updated_at) VALUES ('60000000-0000-4000-8000-00000000000c','60000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-00000000000a','Arena',1,1)",
      )
      .run();
    await expect(
      db
        .prepare(
          "INSERT INTO variant_attributes (workspace_id,variant_id,attribute_id,value_id,created_at,updated_at) VALUES ('60000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000006','60000000-0000-4000-8000-00000000000b','60000000-0000-4000-8000-00000000000c',1,1)",
        )
        .run(),
    ).rejects.toThrow();
    await expect(
      db
        .prepare(
          "INSERT INTO product_images (id,workspace_id,product_id,variant_id,object_key,alt,created_at,updated_at) VALUES ('60000000-0000-4000-8000-000000000009','60000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000003','60000000-0000-4000-8000-000000000007','key','alt',1,1)",
        )
        .run(),
    ).rejects.toThrow();
    await db
      .prepare(
        "INSERT INTO categories (id,workspace_id,slug,name,parent_id,created_at,updated_at) VALUES ('60000000-0000-4000-8000-00000000000d','60000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-00000000000d','C1',NULL,1,1)",
      )
      .run();
    await db
      .prepare(
        "INSERT INTO categories (id,workspace_id,slug,name,parent_id,created_at,updated_at) VALUES ('60000000-0000-4000-8000-00000000000e','60000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-00000000000e','C2','60000000-0000-4000-8000-00000000000d',1,1)",
      )
      .run();
    await expect(
      db
        .prepare(
          "UPDATE categories SET parent_id = '60000000-0000-4000-8000-00000000000e' WHERE id = '60000000-0000-4000-8000-00000000000d'",
        )
        .run(),
    ).rejects.toThrow();
    const plan = await db
      .prepare("EXPLAIN QUERY PLAN SELECT * FROM products WHERE workspace_id = ? AND slug = ?")
      .bind("60000000-0000-4000-8000-000000000001", "mesa")
      .all<{ detail: string }>();
    expect(plan.results.some((row) => row.detail.includes("products_workspace_slug_uq"))).toBe(
      true,
    );
    expect((await db.prepare("PRAGMA foreign_key_check").all()).results).toEqual([]);
  });
});
