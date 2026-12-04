/// <reference types="@cloudflare/vitest-plugin/types" />
import { applyD1Migrations, type D1Migration } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { catalogTemplateV1 } from "../../src/modules/catalog/template-v1";
import { databaseReady } from "../../src/server/db/readiness";
import { seedCatalogTemplate } from "../../src/server/db/seed";
import { api } from "../../src/server/api/routes";

describe("D1 readiness", () => {
  it("fails safely before migration or seed and succeeds after both", async () => {
    expect(await databaseReady(undefined)).toBe(false);
    expect(await databaseReady(env.DB)).toBe(false);
    await applyD1Migrations(
      env.DB,
      (env as typeof env & { TEST_MIGRATIONS: D1Migration[] }).TEST_MIGRATIONS,
    );
    expect(await databaseReady(env.DB)).toBe(false);
    await seedCatalogTemplate(env.DB, "catalog-v1", catalogTemplateV1);
    expect(await databaseReady(env.DB)).toBe(true);
    const response = await api.request("/api/readiness", {}, env);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ready" });
    const missing = await api.request("/api/readiness", {}, {
      ...env,
      DB: undefined,
    } as unknown as Cloudflare.Env);
    expect(missing.status).toBe(503);
    expect(await missing.json()).toEqual({ status: "unavailable" });
    const production = await api.request("/api/readiness", {}, {
      ...env,
      APP_ENV: "production",
    } as unknown as Cloudflare.Env);
    expect(production.status).toBe(404);
  });
});
