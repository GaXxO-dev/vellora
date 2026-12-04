import { applyD1Migrations, type D1Migration } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect } from "vitest";

export async function verifyLegacyKey(table: "categories" | "collections" | "product_variants") {
  const db = env.DB;
  if (!db) throw new Error("Missing test D1 binding");
  const migrations = (env as typeof env & { TEST_MIGRATIONS: D1Migration[] }).TEST_MIGRATIONS;
  const id = "20000000-0000-4000-8000-000000000001";
  const workspace = "10000000-0000-4000-8000-000000000001";
  await applyD1Migrations(db, migrations.slice(0, 3));
  await db
    .prepare(
      "INSERT INTO workspaces (id,expires_at,last_active_at,created_at,updated_at) VALUES (?,1,1,1,1)",
    )
    .bind(workspace)
    .run();
  if (table === "categories") {
    await db
      .prepare(
        "INSERT INTO categories (id,workspace_id,slug,name,created_at,updated_at) VALUES (?,?,'Bad key','name',1,1)",
      )
      .bind(id, workspace)
      .run();
  } else if (table === "collections") {
    await db
      .prepare(
        "INSERT INTO collections (id,workspace_id,slug,title,description,created_at,updated_at) VALUES (?,?,'Bad key','title','desc',1,1)",
      )
      .bind(id, workspace)
      .run();
  } else {
    await db
      .prepare(
        "INSERT INTO products (id,workspace_id,slug,name,description,created_at,updated_at) VALUES (?,?,'good','name','desc',1,1)",
      )
      .bind(id, workspace)
      .run();
    await db
      .prepare(
        "INSERT INTO product_variants (id,workspace_id,product_id,sku,title,price_cents,created_at,updated_at) VALUES (?,?,?,'bad key','title',1,1,1)",
      )
      .bind(id, workspace, id)
      .run();
  }
  await applyD1Migrations(db, migrations.slice(0, 5));
  await expect(applyD1Migrations(db, migrations)).rejects.toThrow();
  const column = table === "product_variants" ? "sku" : "slug";
  expect(
    await db.prepare(`SELECT ${column} AS value FROM ${table} WHERE id = ?`).bind(id).first(),
  ).toEqual({ value: table === "product_variants" ? "bad key" : "Bad key" });
  expect(
    (await db.prepare("SELECT name FROM d1_migrations WHERE name LIKE '0005%'").all()).results,
  ).toEqual([]);
  await db
    .prepare(`UPDATE ${table} SET ${column} = ? WHERE id = ?`)
    .bind(table === "product_variants" ? "FIXED" : "fixed", id)
    .run();
  await applyD1Migrations(db, migrations);
}
