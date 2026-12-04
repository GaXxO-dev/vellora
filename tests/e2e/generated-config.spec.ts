import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { parseConfigFileTextToJson } from "typescript";
import { validateDeploymentArtifacts } from "../../src/server/deployment-validation";

type GeneratedConfig = {
  name: string;
  account_id?: string;
  vars: Record<string, string>;
  images?: unknown;
  kv_namespaces?: { binding: string; id?: string }[];
  d1_databases?: { binding: string; database_id?: string; remote?: boolean }[];
  previews: {
    vars: Record<string, string>;
    kv_namespaces?: { binding: string; id?: string }[];
    d1_databases?: { binding: string; database_id?: string }[];
    images?: unknown;
  };
};

test("the built test Worker has safe, explicit modes", () => {
  // This checks the build artifact, not only the input Wrangler configuration.
  // A missing KV id is not evidence that remotely provisioned bindings are isolated.
  const config = JSON.parse(
    readFileSync(".test-dist/server/wrangler.json", "utf8"),
  ) as GeneratedConfig;
  expect(config.vars).toMatchObject({
    APP_ENV: "test",
    APP_MODE: "demo",
    PAYMENTS_MODE: "fake",
    EMAIL_MODE: "demo",
  });
  expect(config.images).toBeUndefined();
  expect(config.kv_namespaces).toContainEqual(expect.objectContaining({ binding: "SESSION" }));
  expect(config.d1_databases).toEqual([
    expect.objectContaining({
      binding: "DB",
      database_id: "00000000-0000-4000-8000-000000000002",
    }),
  ]);
  expect(config.d1_databases?.[0].remote).not.toBe(true);
});

test("the separate production build preserves explicit production and preview bindings", () => {
  const config = JSON.parse(readFileSync("dist/server/wrangler.json", "utf8")) as GeneratedConfig;
  const source = parseConfigFileTextToJson(
    "wrangler.jsonc",
    readFileSync("wrangler.jsonc", "utf8"),
  );
  expect(source.error).toBeUndefined();
  const input = source.config as GeneratedConfig;
  expect(config.name).toBe("vellora");
  expect(config.vars).toMatchObject({
    APP_ENV: "production",
    APP_MODE: "demo",
    PAYMENTS_MODE: "sandbox",
    EMAIL_MODE: "demo",
  });
  expect(config.previews.vars).toMatchObject({
    APP_ENV: "preview",
    APP_MODE: "demo",
    PAYMENTS_MODE: "fake",
    EMAIL_MODE: "demo",
  });
  expect(config.images).toBeUndefined();
  expect(config.previews.images).toBeUndefined();
  expect(config.d1_databases).toEqual([
    expect.objectContaining({
      binding: "DB",
      database_id: "1dfc195f-f165-4515-aef5-da69a2464995",
    }),
  ]);
  expect(config.previews.d1_databases).toEqual([
    expect.objectContaining({
      binding: "DB",
      database_id: "ac12de0b-52f2-4715-bc48-0a58a2094d4b",
    }),
  ]);
  expect(config.kv_namespaces).toEqual(input.kv_namespaces);
  expect(config.previews.kv_namespaces).toEqual(input.previews.kv_namespaces);
  expect(config.kv_namespaces?.[0].id).toMatch(/^[a-f0-9]{32}$/);
  expect(config.previews.kv_namespaces?.[0].id).toMatch(/^[a-f0-9]{32}$/);
  expect(config.kv_namespaces?.[0].id).not.toBe(config.previews.kv_namespaces?.[0].id);
});

test("the built artifact fails the strict remote gate when its SESSION id is removed", () => {
  const production = JSON.parse(
    readFileSync("dist/server/wrangler.json", "utf8"),
  ) as GeneratedConfig;
  production.account_id = "d".repeat(32);
  production.kv_namespaces = [{ binding: "SESSION" }];
  production.d1_databases = [];
  production.previews.d1_databases = [];
  // An otherwise valid synthetic staging artifact cannot make missing production IDs safe.
  const staging = {
    name: "vellora-staging",
    account_id: "e".repeat(32),
    vars: {
      APP_ENV: "staging",
      APP_MODE: "demo",
      PAYMENTS_MODE: "sandbox",
      EMAIL_MODE: "demo",
    },
    kv_namespaces: [{ binding: "SESSION", id: "c".repeat(32) }],
  };
  expect(() =>
    validateDeploymentArtifacts(production, staging, {
      productionAccountId: "d".repeat(32),
      stagingAccountId: "e".repeat(32),
      productionSessionId: "a".repeat(32),
      previewSessionId: "b".repeat(32),
      stagingSessionId: "c".repeat(32),
    }),
  ).toThrow(/SESSION/);
});
