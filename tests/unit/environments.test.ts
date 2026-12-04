import { readFileSync } from "node:fs";
import { parseConfigFileTextToJson } from "typescript";
import { describe, expect, it } from "vitest";
import {
  validateDeploymentArtifacts,
  validatePreviewMigrationConfig,
  validateStagingDeploymentArtifact,
} from "../../src/server/deployment-validation";

type Bindings = {
  vars?: Record<string, unknown>;
  d1_databases?: { database_id?: string; preview_database_id?: string }[];
  kv_namespaces?: { id?: string; preview_id?: string }[];
  r2_buckets?: { bucket_name?: string; preview_bucket_name?: string }[];
};

const parsed = parseConfigFileTextToJson("wrangler.jsonc", readFileSync("wrangler.jsonc", "utf8"));
if (parsed.error) throw new Error("Cannot parse wrangler.jsonc");
const config = parsed.config as Bindings & {
  previews: Bindings;
  env: { staging: Bindings };
};

describe("non-production configuration", () => {
  it("uses explicit safe modes for previews and staging", () => {
    expect(config.previews.vars).toMatchObject({
      APP_ENV: "preview",
      APP_MODE: "demo",
      PAYMENTS_MODE: "fake",
      EMAIL_MODE: "demo",
    });
    expect(config.env.staging.vars).toMatchObject({
      APP_ENV: "staging",
      APP_MODE: "demo",
      PAYMENTS_MODE: "sandbox",
      EMAIL_MODE: "demo",
    });
  });

  it("checks any declared preview IDs; missing IDs leave remote isolation unverified", () => {
    const identifiers = (bindings: Bindings) =>
      [
        ...(bindings.d1_databases ?? []).flatMap((x) => [x.database_id, x.preview_database_id]),
        ...(bindings.kv_namespaces ?? []).flatMap((x) => [x.id, x.preview_id]),
        ...(bindings.r2_buckets ?? []).flatMap((x) => [x.bucket_name, x.preview_bucket_name]),
      ].filter((value): value is string => Boolean(value));
    const protectedResources = new Set([
      ...identifiers(config),
      ...identifiers(config.env.staging),
    ]);
    const previewIds = identifiers(config.previews);
    if (previewIds.length === 0 || protectedResources.size === 0) {
      console.warn("Remote binding isolation is unverified: one or more resource IDs are absent.");
    }
    for (const id of previewIds) expect(protectedResources.has(id)).toBe(false);
  });
});

describe("staging-only configuration guard", () => {
  const approved = {
    accountId: "a".repeat(32),
    sessionId: "b".repeat(32),
    previewSessionId: "c".repeat(32),
    productionSessionId: "d".repeat(32),
    productionD1Id: "11111111-1111-4111-8111-111111111111",
    previewD1Id: "22222222-2222-4222-8222-222222222222",
    stagingD1Id: "33333333-3333-4333-8333-333333333333",
  };
  const fixture = () => ({
    account_id: approved.accountId,
    name: "vellora-staging",
    topLevelName: "vellora",
    targetEnvironment: "staging",
    main: "entry.mjs",
    no_bundle: true,
    assets: { binding: "ASSETS", directory: "../client" },
    kv_namespaces: [{ binding: "SESSION", id: approved.sessionId }],
    d1_databases: [
      {
        binding: "DB",
        database_name: "vellora-staging-db",
        database_id: approved.stagingD1Id,
        migrations_dir: "../../drizzle",
      },
    ],
    vars: { APP_ENV: "staging", APP_MODE: "demo", PAYMENTS_MODE: "sandbox", EMAIL_MODE: "demo" },
    previews: {
      kv_namespaces: [{ binding: "SESSION", id: approved.previewSessionId }],
      d1_databases: [
        {
          binding: "DB",
          database_name: "vellora-preview-db",
          database_id: approved.previewD1Id,
          migrations_dir: "drizzle",
        },
      ],
      vars: { APP_ENV: "preview", APP_MODE: "demo", PAYMENTS_MODE: "fake", EMAIL_MODE: "demo" },
    },
  });

  it("accepts the approved staging target and rejects missing manifest identifiers", () => {
    expect(() => validateStagingDeploymentArtifact(fixture(), approved)).not.toThrow();
    expect(() =>
      validateStagingDeploymentArtifact(fixture(), { ...approved, accountId: "" }),
    ).toThrow();
  });

  it("rejects unknown options and previously unchecked bindings", () => {
    expect(() =>
      validateStagingDeploymentArtifact({ ...fixture(), new_binding_type: [] }, approved),
    ).toThrow(/unknown/);
    expect(() =>
      validateStagingDeploymentArtifact(
        { ...fixture(), analytics_engine_datasets: [{ binding: "DATA" }] },
        approved,
      ),
    ).toThrow(/unsupported/i);
    expect(() =>
      validateStagingDeploymentArtifact(
        { ...fixture(), previews: { ...fixture().previews, services: [] } },
        approved,
      ),
    ).toThrow(/preview/i);
    for (const changes of [
      { rules: [{ type: "Data", globs: ["**/*"] }] },
      { python_modules: { include: ["../../secret"] } },
      { observability: { enabled: true, logs: { destination: "external" } } },
      { dev: { remote: true } },
      { configPath: "/tmp/../wrangler.jsonc", userConfigPath: "/tmp/../wrangler.jsonc" },
      { queues: { producers: [{ binding: "QUEUE" }], consumers: [] } },
    ]) {
      expect(() =>
        validateStagingDeploymentArtifact({ ...fixture(), ...changes }, approved),
      ).toThrow();
    }
  });

  it("fails closed for invalid D1 bindings", () => {
    for (const databases of [
      [{ binding: "DB", database_id: "00000000-0000-4000-8000-000000000001" }],
      [{ binding: "DB" }, { binding: "DB" }],
      [{ binding: "UNEXPECTED" }],
    ]) {
      expect(() =>
        validateStagingDeploymentArtifact({ ...fixture(), d1_databases: databases }, approved),
      ).toThrow();
      expect(() =>
        validateStagingDeploymentArtifact(
          { ...fixture(), previews: { ...fixture().previews, d1_databases: databases } },
          approved,
        ),
      ).toThrow();
    }
  });

  it("rejects crossed, missing and locally emulated D1 targets", () => {
    for (const change of [
      { previewD1Id: approved.stagingD1Id },
      { stagingD1Id: "" },
      { stagingD1Id: approved.productionD1Id },
      { productionD1Id: "00000000-0000-4000-8000-000000000001" },
    ]) {
      expect(() =>
        validateStagingDeploymentArtifact(fixture(), { ...approved, ...change }),
      ).toThrow();
    }
    expect(() =>
      validateStagingDeploymentArtifact({ ...fixture(), d1_databases: [] }, approved),
    ).toThrow();
    expect(() =>
      validateStagingDeploymentArtifact(
        {
          ...fixture(),
          d1_databases: [{ ...fixture().d1_databases[0], remote: true }],
        },
        approved,
      ),
    ).toThrow();
  });

  it("requires the migration configuration to target the approved Preview database", () => {
    const config = {
      name: "vellora-preview-migrations",
      account_id: "172313ac8b361802ca128d312f4fddb6",
      compatibility_date: "2026-11-01",
      d1_databases: fixture().previews.d1_databases,
    };
    expect(() => validatePreviewMigrationConfig(config, approved.previewD1Id)).not.toThrow();
    expect(() => validatePreviewMigrationConfig(config, approved.stagingD1Id)).toThrow();
    expect(() =>
      validatePreviewMigrationConfig({ ...config, unsafe: true }, approved.previewD1Id),
    ).toThrow();
  });

  it("uses the same strict allowlist for production as staging", () => {
    const stage = fixture();
    const production = {
      ...stage,
      name: "vellora",
      targetEnvironment: undefined,
      vars: { ...stage.vars, APP_ENV: "production" },
      kv_namespaces: [{ binding: "SESSION", id: approved.productionSessionId }],
      d1_databases: [
        {
          binding: "DB",
          database_name: "vellora-production-db",
          database_id: approved.productionD1Id,
          migrations_dir: "../../drizzle",
        },
      ],
    };
    expect(() =>
      validateStagingDeploymentArtifact(production, approved, "production"),
    ).not.toThrow();
    for (const extra of [
      { worker_loaders: [{ binding: "UNEXPECTED" }] },
      { analytics_engine_datasets: [{ binding: "UNEXPECTED" }] },
      { vpc_services: [{ binding: "UNEXPECTED" }] },
      { unexpected: true },
    ]) {
      expect(() =>
        validateStagingDeploymentArtifact({ ...production, ...extra }, approved, "production"),
      ).toThrow();
    }
  });

  it("rejects unsafe paths, names, modes and unapproved namespaces", () => {
    for (const changes of [
      { name: "vellora" },
      { main: "../../entry.mjs" },
      { assets: { binding: "ASSETS", directory: "../../production" } },
      { kv_namespaces: [{ binding: "SESSION", id: "d".repeat(32) }] },
      { vars: { ...fixture().vars, EMAIL_MODE: "live" } },
    ]) {
      expect(() =>
        validateStagingDeploymentArtifact({ ...fixture(), ...changes }, approved),
      ).toThrow();
    }
    expect(() =>
      validateStagingDeploymentArtifact(fixture(), {
        ...approved,
        previewSessionId: approved.sessionId,
      }),
    ).toThrow();
    expect(() =>
      validateStagingDeploymentArtifact(fixture(), {
        ...approved,
        productionSessionId: approved.sessionId.toUpperCase(),
      }),
    ).toThrow();
  });
});

describe("strict predeployment validation of generated artifacts", () => {
  const targets = {
    productionAccountId: "d".repeat(32),
    stagingAccountId: "e".repeat(32),
    productionSessionId: "a".repeat(32),
    previewSessionId: "b".repeat(32),
    stagingSessionId: "c".repeat(32),
    productionD1Id: "11111111-1111-4111-8111-111111111111",
    previewD1Id: "22222222-2222-4222-8222-222222222222",
    stagingD1Id: "33333333-3333-4333-8333-333333333333",
  };
  const fixture = () => {
    const target = (environment: "production" | "preview" | "staging", id: string) => ({
      vars: {
        APP_ENV: environment,
        APP_MODE: "demo",
        PAYMENTS_MODE: environment === "preview" ? "fake" : "sandbox",
        EMAIL_MODE: "demo",
      },
      kv_namespaces: [{ binding: "SESSION", id }],
      d1_databases: [
        {
          binding: "DB",
          database_name: `vellora-${environment}-db`,
          database_id:
            environment === "production"
              ? targets.productionD1Id
              : environment === "preview"
                ? targets.previewD1Id
                : targets.stagingD1Id,
          migrations_dir: "drizzle",
        },
      ],
    });
    return {
      production: {
        name: "vellora",
        account_id: targets.productionAccountId,
        ...target("production", "a".repeat(32)),
        previews: target("preview", "b".repeat(32)),
      },
      staging: {
        name: "vellora-staging",
        account_id: targets.stagingAccountId,
        ...target("staging", "c".repeat(32)),
      },
    };
  };

  it("accepts three explicitly isolated synthetic namespaces", () => {
    const { production, staging } = fixture();
    expect(() => validateDeploymentArtifacts(production, staging, targets)).not.toThrow();
  });

  it("rejects unapproved extra KV and deploy-affecting resources", () => {
    const { production, staging } = fixture();
    production.previews.kv_namespaces.push({ binding: "OTHER", id: "f".repeat(32) });
    expect(() => validateDeploymentArtifacts(production, staging, targets)).toThrow(
      /additional KV/,
    );
    production.previews.kv_namespaces.pop();
    expect(() =>
      validateDeploymentArtifacts(
        production,
        { ...staging, d1_databases: [{ binding: "DB" }] },
        targets,
      ),
    ).toThrow(/D1/);
    expect(() =>
      validateDeploymentArtifacts(production, { ...staging, routes: ["example.com/*"] }, targets),
    ).toThrow(/unsupported/);
    expect(() =>
      validateDeploymentArtifacts(
        production,
        { ...staging, vars: { ...staging.vars, EXTRA: "unexpected" } },
        targets,
      ),
    ).toThrow(/unsupported variables/);
  });

  it.each(["production", "preview", "staging"] as const)(
    "rejects a distinct but unapproved %s namespace",
    (environment) => {
      const { production, staging } = fixture();
      const target =
        environment === "preview"
          ? production.previews
          : environment === "staging"
            ? staging
            : production;
      target.kv_namespaces[0].id = "f".repeat(32);
      expect(() => validateDeploymentArtifacts(production, staging, targets)).toThrow(
        /approved manifest/,
      );
    },
  );

  it.each(["production", "preview", "staging"] as const)(
    "rejects missing and malformed %s SESSION ids",
    (environment) => {
      const { production, staging } = fixture();
      const target =
        environment === "preview"
          ? production.previews
          : environment === "staging"
            ? staging
            : production;
      target.kv_namespaces[0].id = "";
      expect(() => validateDeploymentArtifacts(production, staging, targets)).toThrow(/SESSION/);
      target.kv_namespaces[0].id = "placeholder";
      expect(() => validateDeploymentArtifacts(production, staging, targets)).toThrow(/SESSION/);
      target.kv_namespaces = [];
      expect(() => validateDeploymentArtifacts(production, staging, targets)).toThrow(/SESSION/);
    },
  );

  it.each(["production", "preview", "staging"] as const)(
    "rejects duplicate %s SESSION bindings",
    (environment) => {
      const { production, staging } = fixture();
      const target =
        environment === "preview"
          ? production.previews
          : environment === "staging"
            ? staging
            : production;
      target.kv_namespaces.push({ ...target.kv_namespaces[0] });
      expect(() => validateDeploymentArtifacts(production, staging, targets)).toThrow(
        /exactly one/,
      );
    },
  );

  it.each([
    ["preview", "production"],
    ["preview", "staging"],
    ["staging", "production"],
  ] as const)("rejects shared %s and %s namespaces", (left, right) => {
    const { production, staging } = fixture();
    const environments = { preview: production.previews, staging, production };
    environments[left].kv_namespaces[0].id = environments[right].kv_namespaces[0].id.toUpperCase();
    expect(() => validateDeploymentArtifacts(production, staging, targets)).toThrow(/distinct/);
  });

  it("rejects incorrect names, targets and unsafe modes", () => {
    const { production, staging } = fixture();
    staging.name = "vellora";
    expect(() => validateDeploymentArtifacts(production, staging, targets)).toThrow(/names/);
    staging.name = "vellora-staging";
    staging.vars.APP_ENV = "production";
    expect(() => validateDeploymentArtifacts(production, staging, targets)).toThrow(/modes/);
    staging.vars.APP_ENV = "staging";
    production.previews.vars.PAYMENTS_MODE = "sandbox";
    expect(() => validateDeploymentArtifacts(production, staging, targets)).toThrow(/modes/);
    production.previews.vars.PAYMENTS_MODE = "fake";
    production.vars.EMAIL_MODE = "allowlisted";
    expect(() => validateDeploymentArtifacts(production, staging, targets)).toThrow(/modes/);
  });

  it("rejects absent, invalid and incorrectly targeted accounts", () => {
    const { production, staging } = fixture();
    expect(() => validateDeploymentArtifacts(production, staging, {})).toThrow(/account/);
    staging.account_id = "f".repeat(32);
    expect(() => validateDeploymentArtifacts(production, staging, targets)).toThrow(/account/);
    expect(() =>
      validateDeploymentArtifacts(production, staging, { ...targets, stagingAccountId: "bad" }),
    ).toThrow(/account/);
  });
});
