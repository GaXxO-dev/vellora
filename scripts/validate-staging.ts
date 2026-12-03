import { readFileSync } from "node:fs";
import { parseConfigFileTextToJson } from "typescript";
import { validateStagingDeploymentArtifact } from "../src/server/deployment-validation";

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
    previews: { kv_namespaces: { id: string }[] };
    env: { staging: { kv_namespaces: { id: string }[] } };
  };
  const approved =
    mode === "build"
      ? {
          accountId: config.account_id,
          sessionId: config.env.staging.kv_namespaces[0].id,
          previewSessionId: config.previews.kv_namespaces[0].id,
          productionSessionId: config.kv_namespaces[0].id,
        }
      : {
          accountId: process.env.CLOUDFLARE_ACCOUNT_ID ?? "",
          sessionId: process.env.STAGING_SESSION_ID ?? "",
          previewSessionId: process.env.PREVIEW_SESSION_ID ?? "",
          productionSessionId: process.env.PRODUCTION_SESSION_ID ?? "",
        };
  validateStagingDeploymentArtifact(generated, approved);
  console.log("Staging configuration passed validation.");
} catch {
  console.error("Staging configuration validation failed.");
  process.exitCode = 1;
}
