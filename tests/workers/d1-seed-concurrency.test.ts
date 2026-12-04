/// <reference types="@cloudflare/vitest-plugin/types" />
import { applyD1Migrations, type D1Migration } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import { catalogTemplateV1 } from "../../src/modules/catalog/template-v1";
import { seedCatalogTemplate } from "../../src/server/db/seed";

it("accepts concurrent identical seed attempts without replacing a snapshot", async () => {
  const db = env.DB;
  if (!db) throw new Error("Missing test D1 binding");
  const migrations = (env as typeof env & { TEST_MIGRATIONS: D1Migration[] }).TEST_MIGRATIONS;
  await applyD1Migrations(db, migrations);
  const results = await Promise.all([
    seedCatalogTemplate(db, "concurrent-v1", catalogTemplateV1),
    seedCatalogTemplate(db, "concurrent-v1", catalogTemplateV1),
  ]);
  expect(results[0]).toEqual(results[1]);
  const count = await db
    .prepare("SELECT count(*) AS count FROM catalog_templates WHERE version = ?")
    .bind("concurrent-v1")
    .first<{ count: number }>();
  expect(count?.count).toBe(1);
});
