import { readFileSync } from "node:fs";
import { parseConfigFileTextToJson } from "typescript";
import { assertMigrationReadiness, migrationDigest } from "../src/server/db/migration-digest";
import {
  validateDeploymentArtifacts,
  validatePreviewMigrationConfig,
  validateStagingDeploymentArtifact,
} from "../src/server/deployment-validation";

// Pass preserved production/staging artifacts and an independently approved target manifest.
const paths = process.argv.slice(2);
try {
  if (paths.length !== 3) {
    throw new Error(
      "Usage: bun run scripts/validate-deployment.ts <production.json> <staging.json> <approved-targets.json>",
    );
  }
  const [production, staging, targets] = paths.map(
    (path) => JSON.parse(readFileSync(path, "utf8")) as unknown,
  );
  validateDeploymentArtifacts(production, staging, targets);
  if (
    typeof targets !== "object" ||
    targets === null ||
    !("previewD1Id" in targets) ||
    typeof targets.previewD1Id !== "string" ||
    !("previewD1MigrationsSha256" in targets) ||
    typeof targets.previewD1MigrationsSha256 !== "string" ||
    !("stagingD1MigrationsSha256" in targets) ||
    typeof targets.stagingD1MigrationsSha256 !== "string" ||
    !("productionD1MigrationsSha256" in targets) ||
    typeof targets.productionD1MigrationsSha256 !== "string"
  ) {
    throw new Error("Missing independent migration readiness evidence");
  }
  const migration = parseConfigFileTextToJson(
    "wrangler.preview-migrations.jsonc",
    readFileSync("wrangler.preview-migrations.jsonc", "utf8"),
  );
  if (migration.error) throw new Error("Invalid Preview migration configuration");
  validatePreviewMigrationConfig(migration.config, targets.previewD1Id);
  const actual = await migrationDigest("drizzle");
  assertMigrationReadiness(actual, targets.previewD1MigrationsSha256);
  assertMigrationReadiness(actual, targets.stagingD1MigrationsSha256);
  assertMigrationReadiness(actual, targets.productionD1MigrationsSha256);
  const manifest = targets as Record<string, unknown>;
  const field = (name: string): string => {
    const value = manifest[name];
    if (typeof value !== "string") throw new Error("Invalid approved manifest");
    return value;
  };
  const approved = {
    accountId: field("stagingAccountId"),
    sessionId: field("stagingSessionId"),
    previewSessionId: field("previewSessionId"),
    productionSessionId: field("productionSessionId"),
    stagingD1Id: field("stagingD1Id"),
    previewD1Id: field("previewD1Id"),
    productionD1Id: field("productionD1Id"),
  };
  if (field("productionAccountId") !== approved.accountId) throw new Error("Account mismatch");
  for (const environment of ["preview", "staging", "production"] as const) {
    if (
      field(`${environment}D1ReadyId`) !== field(`${environment}D1Id`) ||
      field(`${environment}D1ReadyAccountId`) !== approved.accountId
    ) {
      throw new Error("Migration readiness target mismatch");
    }
  }
  validateStagingDeploymentArtifact(staging, approved);
  validateStagingDeploymentArtifact(production, approved, "production");
  console.log(
    "Generated deployment configuration and approved migration digests passed validation.",
  );
} catch (error) {
  // Do not print file contents, namespace IDs, or credentials.
  console.error(error instanceof SyntaxError ? "Invalid generated JSON" : (error as Error).message);
  process.exitCode = 1;
}
