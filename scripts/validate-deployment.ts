import { readFileSync } from "node:fs";
import { validateDeploymentArtifacts } from "../src/server/deployment-validation";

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
  console.log("Generated deployment configuration passed local SESSION and mode checks.");
} catch (error) {
  // Do not print file contents, namespace IDs, or credentials.
  console.error(error instanceof SyntaxError ? "Invalid generated JSON" : (error as Error).message);
  process.exitCode = 1;
}
