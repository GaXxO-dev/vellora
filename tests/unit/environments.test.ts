import { readFileSync } from "node:fs";
import { parseConfigFileTextToJson } from "typescript";
import { describe, expect, it } from "vitest";
import { validateDeploymentArtifacts } from "../../src/server/deployment-validation";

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

describe("strict predeployment validation of generated artifacts", () => {
  const targets = {
    productionAccountId: "d".repeat(32),
    stagingAccountId: "e".repeat(32),
    productionSessionId: "a".repeat(32),
    previewSessionId: "b".repeat(32),
    stagingSessionId: "c".repeat(32),
  };
  const fixture = () => {
    const target = (environment: string, id: string) => ({
      vars: {
        APP_ENV: environment,
        APP_MODE: "demo",
        PAYMENTS_MODE: environment === "preview" ? "fake" : "sandbox",
        EMAIL_MODE: "demo",
      },
      kv_namespaces: [{ binding: "SESSION", id }],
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
