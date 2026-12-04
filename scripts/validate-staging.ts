import { readFileSync } from "node:fs";
import { parseConfigFileTextToJson } from "typescript";
import {
  validatePreviewMigrationConfig,
  validateStagingDeploymentArtifact,
} from "../src/server/deployment-validation";
import {
  assertMigrationReadiness,
  assertMigrationTarget,
  migrationDigest,
} from "../src/server/db/migration-digest";

try {
  const [mode, configPath] = process.argv.slice(2);
  if (!["build", "deploy"].includes(mode) || !configPath) throw new Error("Invalid arguments");
  const generated = JSON.parse(readFileSync(configPath, "utf8")) as unknown;
  if (
    typeof generated !== "object" ||
    generated === null ||
    !("configPath" in generated) ||
    generated.configPath !== `${process.env.GITHUB_WORKSPACE ?? process.cwd()}/wrangler.jsonc`
  ) {
    throw new Error("Unexpected generated source path");
  }
  const source = parseConfigFileTextToJson(
    "wrangler.jsonc",
    readFileSync("wrangler.jsonc", "utf8"),
  );
  if (source.error) throw new Error("Invalid source configuration");
  const config = source.config as {
    account_id: string;
    kv_namespaces: { id: string }[];
    d1_databases: { database_id: string }[];
    previews: { kv_namespaces: { id: string }[]; d1_databases: { database_id: string }[] };
    env: { staging: { kv_namespaces: { id: string }[]; d1_databases: { database_id: string }[] } };
  };
  const approved =
    mode === "build"
      ? {
          accountId: config.account_id,
          sessionId: config.env.staging.kv_namespaces[0].id,
          previewSessionId: config.previews.kv_namespaces[0].id,
          productionSessionId: config.kv_namespaces[0].id,
          stagingD1Id: config.env.staging.d1_databases[0].database_id,
          previewD1Id: config.previews.d1_databases[0].database_id,
          productionD1Id: config.d1_databases[0].database_id,
        }
      : {
          accountId: process.env.CLOUDFLARE_ACCOUNT_ID ?? "",
          sessionId: process.env.STAGING_SESSION_ID ?? "",
          previewSessionId: process.env.PREVIEW_SESSION_ID ?? "",
          productionSessionId: process.env.PRODUCTION_SESSION_ID ?? "",
          stagingD1Id: process.env.STAGING_D1_ID ?? "",
          previewD1Id: process.env.PREVIEW_D1_ID ?? "",
          productionD1Id: process.env.PRODUCTION_D1_ID ?? "",
        };
  if (config.d1_databases[0].database_id !== approved.productionD1Id) {
    throw new Error("Production D1 target does not match approved manifest");
  }
  validateStagingDeploymentArtifact(generated, approved);
  const migrationConfig = parseConfigFileTextToJson(
    "wrangler.preview-migrations.jsonc",
    readFileSync("wrangler.preview-migrations.jsonc", "utf8"),
  );
  if (migrationConfig.error) throw new Error("Invalid Preview migration configuration");
  validatePreviewMigrationConfig(migrationConfig.config, approved.previewD1Id);
  if (mode === "deploy") {
    assertMigrationTarget(
      approved.accountId,
      approved.stagingD1Id,
      process.env.STAGING_D1_READY_ACCOUNT_ID ?? "",
      process.env.STAGING_D1_READY_DATABASE_ID ?? "",
    );
    assertMigrationReadiness(
      await migrationDigest("drizzle"),
      process.env.STAGING_D1_MIGRATIONS_SHA256 ?? "",
    );
  }
  console.log("Staging configuration passed validation.");
} catch {
  console.error("Staging configuration validation failed.");
  process.exitCode = 1;
}
