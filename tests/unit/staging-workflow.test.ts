import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("downloads the expected artifact ID directly into the verified directory", () => {
  const workflow = readFileSync(".github/workflows/staging.yml", "utf8");
  expect(workflow).toMatch(
    /artifact-ids: \$\{\{ needs\.build\.outputs\.artifact_id \}\}\s+path: \$\{\{ runner\.temp \}\}\/download\s+merge-multiple: true/,
  );
  expect(workflow).toContain('"$RUNNER_TEMP/download/staging.tar.gz"');
});
