/// <reference types="@cloudflare/vitest-plugin/types" />
import { applyD1Migrations, type D1Migration } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, it } from "vitest";

const db = (() => {
  if (!env.DB) throw new Error("Missing test D1 binding");
  return env.DB;
})();
const migrations = (env as typeof env & { TEST_MIGRATIONS: D1Migration[] }).TEST_MIGRATIONS;
const workspace = "10000000-0000-4000-8000-000000000001";
const a = "20000000-0000-4000-8000-000000000001";
const b = "20000000-0000-4000-8000-000000000002";
const c = "20000000-0000-4000-8000-000000000003";
const d = "20000000-0000-4000-8000-000000000004";

async function run(sql: string, ...args: string[]) {
  return db
    .prepare(sql)
    .bind(...args)
    .run();
}

it("rejects incompatible upgrades without rewriting data, then enforces catalog integrity", async () => {
  await applyD1Migrations(db, migrations.slice(0, 3));
  await run(
    "INSERT INTO workspaces (id,expires_at,last_active_at,created_at,updated_at) VALUES (?,1,1,1,1)",
    workspace,
  );
  await run(
    "INSERT INTO products (id,workspace_id,slug,name,description,created_at,updated_at) VALUES (?,?,'Bad slug','name','desc',1,1)",
    a,
    workspace,
  );
  await run(
    "INSERT INTO categories (id,workspace_id,slug,name,created_at,updated_at) VALUES (?,?,'Bad slug','name',1,1)",
    c,
    workspace,
  );
  await run(
    "INSERT INTO collections (id,workspace_id,slug,title,description,created_at,updated_at) VALUES (?,?,'Bad slug','title','desc',1,1)",
    b,
    workspace,
  );
  await run(
    "INSERT INTO product_variants (id,workspace_id,product_id,sku,title,price_cents,created_at,updated_at) VALUES (?,?,?,'bad sku','title',1,1,1)",
    a,
    workspace,
    a,
  );
  await applyD1Migrations(db, migrations.slice(0, 5));
  // Both of these statements succeed before 0005, reproducing the old gaps.
  await run(
    "INSERT INTO categories (id,workspace_id,slug,name,parent_id,created_at,updated_at) VALUES (?,?,'a','A',?,1,1),(?,?,'b','B',?,1,1)",
    a,
    workspace,
    b,
    b,
    workspace,
    a,
  );
  await run(
    "INSERT INTO collections (id,workspace_id,slug,title,description,created_at,updated_at) VALUES (?,?,?,'title','desc',1,1)",
    c,
    workspace,
    "valid\0bad",
  );

  const rejectedUpgrade = async () => {
    await expect(applyD1Migrations(db, migrations)).rejects.toThrow();
    expect(
      await db
        .prepare(
          "SELECT name FROM sqlite_master WHERE name IN ('_migration_0005_guard','categories_no_cycle_insert')",
        )
        .all(),
    ).toMatchObject({ results: [] });
    expect(
      await db.prepare("SELECT name FROM d1_migrations WHERE name LIKE '0005%'").all(),
    ).toMatchObject({ results: [] });
  };
  // Isolate each violation so no other failing row can mask a missing guard.
  await run("UPDATE categories SET parent_id = NULL WHERE id = ?", a);
  await run("UPDATE collections SET slug = 'valid' WHERE id = ?", c);
  await run("UPDATE categories SET slug = 'fixed' WHERE id = ?", c);
  await run("UPDATE collections SET slug = 'fixed' WHERE id = ?", b);
  await run("UPDATE product_variants SET sku = 'FIXED' WHERE id = ?", a);
  await rejectedUpgrade();
  expect(await db.prepare("SELECT slug FROM products WHERE id = ?").bind(a).first()).toEqual({
    slug: "Bad slug",
  });
  await run("UPDATE products SET slug = 'good' WHERE id = ?", a);
  for (const [table, column, id, valid] of [
    ["products", "slug", a, "good"],
    ["categories", "slug", c, "fixed"],
    ["collections", "slug", c, "valid"],
    ["product_variants", "sku", a, "FIXED"],
  ]) {
    for (const invalid of ["nul", "blob"]) {
      if (invalid === "nul") {
        await run(`UPDATE ${table} SET ${column} = ? WHERE id = ?`, `${valid}\0bad`, id);
      } else {
        await run(`UPDATE ${table} SET ${column} = CAST(? AS BLOB) WHERE id = ?`, valid, id);
      }
      await rejectedUpgrade();
      const row = await db
        .prepare(
          `SELECT typeof(${column}) AS type, instr(${column},char(0)) AS nul FROM ${table} WHERE id = ?`,
        )
        .bind(id)
        .first<{ type: string; nul: number }>();
      expect(invalid === "nul" ? row?.nul : row?.type).toBe(
        invalid === "nul" ? valid.length + 1 : "blob",
      );
      await run(`UPDATE ${table} SET ${column} = ? WHERE id = ?`, valid, id);
    }
  }
  // Restore the reproduced legacy cycle without violating the existing update trigger.
  await run("DELETE FROM categories WHERE id = ?", b);
  await run("DELETE FROM categories WHERE id = ?", a);
  await run(
    "INSERT INTO categories (id,workspace_id,slug,name,parent_id,created_at,updated_at) VALUES (?,?,'a','A',?,1,1),(?,?,'b','B',?,1,1)",
    a,
    workspace,
    b,
    b,
    workspace,
    a,
  );
  await rejectedUpgrade();
  expect(
    (await db.prepare("SELECT id FROM categories WHERE workspace_id = ?").bind(workspace).all())
      .results,
  ).toHaveLength(3);
  await run("UPDATE categories SET parent_id = NULL WHERE id = ?", a);
  await applyD1Migrations(db, migrations);
  await applyD1Migrations(db, migrations);
  await run("DELETE FROM categories WHERE id = ?", c);

  for (const statement of [
    db
      .prepare(
        "INSERT INTO products (id,workspace_id,slug,name,description,created_at,updated_at) VALUES (?,?,CAST('good' AS BLOB),'name','desc',1,1)",
      )
      .bind(c, workspace),
    db.prepare("UPDATE products SET slug = CAST('good' AS BLOB) WHERE id = ?").bind(a),
    db
      .prepare(
        "INSERT INTO categories (id,workspace_id,slug,name,created_at,updated_at) VALUES (?,?,CAST('a' AS BLOB),'name',1,1)",
      )
      .bind(c, workspace),
    db.prepare("UPDATE categories SET slug = CAST('a' AS BLOB) WHERE id = ?").bind(a),
    db
      .prepare(
        "INSERT INTO collections (id,workspace_id,slug,title,description,created_at,updated_at) VALUES (?,?,CAST('valid' AS BLOB),'title','desc',1,1)",
      )
      .bind(d, workspace),
    db.prepare("UPDATE collections SET slug = CAST('valid' AS BLOB) WHERE id = ?").bind(c),
    db
      .prepare(
        "INSERT INTO product_variants (id,workspace_id,product_id,sku,title,price_cents,created_at,updated_at) VALUES (?,?,?,CAST('FIXED' AS BLOB),'title',1,1,1)",
      )
      .bind(b, workspace, a),
    db.prepare("UPDATE product_variants SET sku = CAST('FIXED' AS BLOB) WHERE id = ?").bind(a),
  ])
    await expect(statement.run()).rejects.toThrow(/invalid/);

  // Every key column rejects embedded NUL on both insert and update.
  for (const nul of ["\0bad", "valid\0bad", "valid\0"]) {
    const sku = nul.toUpperCase();
    for (const statement of [
      db
        .prepare(
          "INSERT INTO products (id,workspace_id,slug,name,description,created_at,updated_at) VALUES (?,?,?,'name','desc',1,1)",
        )
        .bind(c, workspace, nul),
      db.prepare("UPDATE products SET slug = ? WHERE id = ?").bind(nul, a),
      db
        .prepare(
          "INSERT INTO categories (id,workspace_id,slug,name,created_at,updated_at) VALUES (?,?,?,'name',1,1)",
        )
        .bind(c, workspace, nul),
      db.prepare("UPDATE categories SET slug = ? WHERE id = ?").bind(nul, a),
      db
        .prepare(
          "INSERT INTO collections (id,workspace_id,slug,title,description,created_at,updated_at) VALUES (?,?,?,'title','desc',1,1)",
        )
        .bind(d, workspace, nul),
      db.prepare("UPDATE collections SET slug = ? WHERE id = ?").bind(nul, c),
      db
        .prepare(
          "INSERT INTO product_variants (id,workspace_id,product_id,sku,title,price_cents,created_at,updated_at) VALUES (?,?,?,?,'title',1,1,1)",
        )
        .bind(b, workspace, a, sku),
    ])
      await expect(statement.run()).rejects.toThrow(/invalid/);
    await run(
      "INSERT OR IGNORE INTO product_variants (id,workspace_id,product_id,sku,title,price_cents,created_at,updated_at) VALUES (?,?,?,'SKU','title',1,1,1)",
      b,
      workspace,
      a,
    );
    await expect(run("UPDATE product_variants SET sku = ? WHERE id = ?", sku, b)).rejects.toThrow(
      /invalid/,
    );
  }
  // A forward-reference tree is valid; two- and three-node cycles are atomic failures.
  await run(
    "INSERT INTO categories (id,workspace_id,slug,name,parent_id,created_at,updated_at) VALUES (?,?,'child','C',?,1,1),(?,?,'root','R',NULL,1,1)",
    c,
    workspace,
    "30000000-0000-4000-8000-000000000001",
    "30000000-0000-4000-8000-000000000001",
    workspace,
  );
  for (const sql of [
    "INSERT INTO categories (id,workspace_id,slug,name,parent_id,created_at,updated_at) VALUES ('40000000-0000-4000-8000-000000000001',?,'p','P','40000000-0000-4000-8000-000000000002',1,1),('40000000-0000-4000-8000-000000000002',?,'q','Q','40000000-0000-4000-8000-000000000001',1,1)",
    "INSERT INTO categories (id,workspace_id,slug,name,parent_id,created_at,updated_at) VALUES ('40000000-0000-4000-8000-000000000003',?,'r','R','40000000-0000-4000-8000-000000000004',1,1),('40000000-0000-4000-8000-000000000004',?,'s','S','40000000-0000-4000-8000-000000000005',1,1),('40000000-0000-4000-8000-000000000005',?,'t','T','40000000-0000-4000-8000-000000000003',1,1)",
  ]) {
    const args = sql.includes("'t'") ? [workspace, workspace, workspace] : [workspace, workspace];
    await expect(run(sql, ...args)).rejects.toThrow(/cycle/);
  }
  expect(
    (await db.prepare("SELECT id FROM categories WHERE id LIKE '40000000-%'").all()).results,
  ).toEqual([]);
  expect((await db.prepare("PRAGMA foreign_key_check").all()).results).toEqual([]);
});
