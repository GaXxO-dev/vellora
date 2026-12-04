/// <reference types="@cloudflare/vitest-plugin/types" />
import { applyD1Migrations, type D1Migration } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeAll, describe, expect, it } from "vitest";

const db = (() => {
  if (!env.DB) throw new Error("The test D1 binding is required");
  return env.DB;
})();
const migrations = (env as typeof env & { TEST_MIGRATIONS: D1Migration[] }).TEST_MIGRATIONS;

const ids = {
  a: "10000000-0000-4000-8000-000000000001",
  b: "10000000-0000-4000-8000-000000000002",
  p: "20000000-0000-4000-8000-000000000001",
  q: "20000000-0000-4000-8000-000000000002",
  r: "20000000-0000-4000-8000-000000000003",
  v: "30000000-0000-4000-8000-000000000001",
  w: "30000000-0000-4000-8000-000000000002",
  x: "40000000-0000-4000-8000-000000000001",
  y: "40000000-0000-4000-8000-000000000002",
  value: "50000000-0000-4000-8000-000000000001",
  missing: "90000000-0000-4000-8000-000000000001",
};

async function run(sql: string, ...values: (string | number | null)[]) {
  return db
    .prepare(sql)
    .bind(...values)
    .run();
}

describe("upgrade guard", () => {
  it("rolls back migration on legacy invalid data without changing that data", async () => {
    await applyD1Migrations(db, migrations.slice(0, 4));
    await run(
      "INSERT INTO workspaces (id,expires_at,last_active_at,created_at,updated_at) VALUES ('legacy',1,1,1,1)",
    );
    await expect(applyD1Migrations(db, migrations)).rejects.toThrow();
    expect(await db.prepare("SELECT id FROM workspaces WHERE id = 'legacy'").first()).toEqual({
      id: "legacy",
    });
    expect(
      await db
        .prepare("SELECT name FROM sqlite_master WHERE name = '_migration_0004_guard'")
        .first(),
    ).toBeNull();
    await run("DELETE FROM workspaces WHERE id = 'legacy'");
    await run(
      "INSERT INTO workspaces (id,expires_at,last_active_at,created_at,updated_at) VALUES (?,8640000000000001,1,1,1)",
      ids.a,
    );
    await expect(applyD1Migrations(db, migrations)).rejects.toThrow();
    expect(
      await db.prepare("SELECT expires_at FROM workspaces WHERE id = ?").bind(ids.a).first(),
    ).toEqual({
      expires_at: 8640000000000001,
    });
    expect(
      await db
        .prepare("SELECT name FROM sqlite_master WHERE name = '_migration_0004_guard'")
        .first(),
    ).toBeNull();
    await run("UPDATE workspaces SET expires_at = 8640000000000000 WHERE id = ?", ids.a);
    await applyD1Migrations(db, migrations);
    await run("DELETE FROM workspaces WHERE id = ?", ids.a);
  });
});

describe("D1 composite relations and bounds", () => {
  beforeAll(async () => {
    await applyD1Migrations(db, migrations);
    for (const id of [ids.a, ids.b]) {
      await run(
        "INSERT INTO workspaces (id,expires_at,last_active_at,created_at,updated_at) VALUES (?,1,1,1,1)",
        id,
      );
    }
    for (const [id, workspace, slug] of [
      [ids.p, ids.a, "p"],
      [ids.q, ids.a, "q"],
      [ids.r, ids.b, "r"],
    ]) {
      await run(
        "INSERT INTO products (id,workspace_id,slug,name,description,created_at,updated_at) VALUES (?,?,?,'name','desc',1,1)",
        id,
        workspace,
        slug,
      );
    }
    for (const [id, workspace, product, sku] of [
      [ids.v, ids.a, ids.p, "V"],
      [ids.w, ids.b, ids.r, "W"],
    ]) {
      await run(
        "INSERT INTO product_variants (id,workspace_id,product_id,sku,title,price_cents,created_at,updated_at) VALUES (?,?,?,?,'title',0,1,1)",
        id,
        workspace,
        product,
        sku,
      );
    }
  });

  it("rejects missing and cross-workspace composite parents", async () => {
    const insert = (product: string) =>
      run(
        "INSERT INTO product_variants (id,workspace_id,product_id,sku,title,price_cents,created_at,updated_at) VALUES (?,?,?,'NEW','title',1,1,1)",
        ids.missing,
        ids.a,
        product,
      );
    await expect(insert(ids.missing)).rejects.toThrow();
    await expect(insert(ids.r)).rejects.toThrow();
    await expect(
      run(
        "INSERT INTO product_categories (workspace_id,product_id,category_id,created_at,updated_at) VALUES (?,?,?,1,1)",
        ids.a,
        ids.p,
        ids.missing,
      ),
    ).rejects.toThrow();
  });

  it("requires attribute values to belong to the selected attribute and workspace", async () => {
    for (const [id, code] of [
      [ids.x, "color"],
      [ids.y, "finish"],
    ]) {
      await run(
        "INSERT INTO attributes (id,workspace_id,code,name,created_at,updated_at) VALUES (?,?,?,'name',1,1)",
        id,
        ids.a,
        code,
      );
    }
    await run(
      "INSERT INTO attribute_values (id,workspace_id,attribute_id,value,created_at,updated_at) VALUES (?,?,?,'value',1,1)",
      ids.value,
      ids.a,
      ids.x,
    );
    const insert = (workspace: string, variant: string, attribute: string, value: string) =>
      run(
        "INSERT INTO variant_attributes (workspace_id,variant_id,attribute_id,value_id,created_at,updated_at) VALUES (?,?,?,?,1,1)",
        workspace,
        variant,
        attribute,
        value,
      );
    await expect(insert(ids.a, ids.v, ids.y, ids.value)).rejects.toThrow();
    await expect(insert(ids.a, ids.v, ids.x, ids.missing)).rejects.toThrow();
    await expect(insert(ids.b, ids.w, ids.x, ids.value)).rejects.toThrow();
    await insert(ids.a, ids.v, ids.x, ids.value);
  });

  it("accepts a null image variant but rejects another product or workspace", async () => {
    const insert = (variant: string | null) =>
      run(
        "INSERT INTO product_images (id,workspace_id,product_id,variant_id,object_key,alt,created_at,updated_at) VALUES (?,?,?,?, 'key','alt',1,1)",
        ids.x,
        ids.a,
        ids.q,
        variant,
      );
    await expect(insert(ids.v)).rejects.toThrow();
    await expect(insert(ids.w)).rejects.toThrow();
    await expect(insert(ids.missing)).rejects.toThrow();
    await insert(null);
  });

  it("rejects invalid storage types and permits nullable dimensions", async () => {
    await run("UPDATE product_variants SET width_mm = NULL WHERE id = ?", ids.v);
    for (const value of [0, -1, 1.5, "invalid"]) {
      await expect(
        run("UPDATE product_variants SET width_mm = ? WHERE id = ?", value, ids.v),
      ).rejects.toThrow();
    }
    await expect(
      run("UPDATE product_variants SET price_cents = NULL WHERE id = ?", ids.v),
    ).rejects.toThrow();
    await expect(
      run("UPDATE product_variants SET price_cents = 1.5 WHERE id = ?", ids.v),
    ).rejects.toThrow();
    await expect(
      run("UPDATE workspaces SET expires_at = -1 WHERE id = ?", ids.a),
    ).rejects.toThrow();
  });

  it("enforces canonical UUIDs on insert and update", async () => {
    const invalid = [
      "not-a-uuid",
      "aaaaaaaa-aaaa-4aaa-7aaa-aaaaaaaaaaaa",
      "aaaaaaaa-aaaa-0aaa-8aaa-aaaaaaaaaaaa",
      "AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa-",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa\u0000",
    ];
    for (const id of invalid) {
      await expect(
        run(
          "INSERT INTO workspaces (id,expires_at,last_active_at,created_at,updated_at) VALUES (?,1,1,1,1)",
          id,
        ),
      ).rejects.toThrow(/invalid identifier/);
      await expect(run("UPDATE products SET id = ? WHERE id = ?", id, ids.q)).rejects.toThrow(
        /invalid identifier/,
      );
    }
    await run("UPDATE products SET id = ? WHERE id = ?", ids.q, ids.q);
  });

  it("enforces independent integer maxima on inserts and updates", async () => {
    await run(
      "UPDATE product_variants SET price_cents = 9007199254740991, width_mm = 2147483647 WHERE id = ?",
      ids.v,
    );
    await run("UPDATE workspaces SET expires_at = 8640000000000000 WHERE id = ?", ids.a);
    for (const statement of [
      "UPDATE product_variants SET price_cents = 9007199254740992",
      "UPDATE product_variants SET width_mm = 2147483648",
      "UPDATE product_variants SET updated_at = 8640000000000001",
    ]) {
      await expect(run(`${statement} WHERE id = ?`, ids.v)).rejects.toThrow(/upper bound/);
    }
    await expect(
      run(
        "INSERT INTO workspaces (id,expires_at,last_active_at,created_at,updated_at) VALUES (?,8640000000000001,1,1,1)",
        ids.missing,
      ),
    ).rejects.toThrow(/upper bound/);
    await expect(
      run(
        "INSERT INTO inventory (id,workspace_id,variant_id,on_hand,reserved,created_at,updated_at) VALUES (?,?,?,2147483648,0,1,1)",
        ids.missing,
        ids.a,
        ids.v,
      ),
    ).rejects.toThrow(/upper bound/);
    await run(
      "INSERT INTO inventory (id,workspace_id,variant_id,on_hand,reserved,created_at,updated_at) VALUES (?,?,?,2147483647,0,1,1)",
      ids.missing,
      ids.a,
      ids.v,
    );
    await expect(
      run("UPDATE inventory SET on_hand = 2147483648 WHERE id = ?", ids.missing),
    ).rejects.toThrow(/upper bound/);
  });

  it("rejects multi-level category cycles and preserves the original graph", async () => {
    for (const [id, slug, parent] of [
      [ids.x, "x", null],
      [ids.y, "y", ids.x],
      [ids.value, "z", ids.y],
    ]) {
      await run(
        "INSERT INTO categories (id,workspace_id,slug,name,parent_id,created_at,updated_at) VALUES (?,?,?,'name',?,1,1)",
        id,
        ids.a,
        slug,
        parent,
      );
    }
    await expect(
      run("UPDATE categories SET parent_id = ? WHERE id = ?", ids.value, ids.x),
    ).rejects.toThrow();
    expect(
      await db.prepare("SELECT parent_id FROM categories WHERE id = ?").bind(ids.x).first(),
    ).toEqual({ parent_id: null });
    expect((await db.prepare("PRAGMA foreign_key_check").all()).results).toEqual([]);
  });
});
