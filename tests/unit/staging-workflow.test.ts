import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { expect, it } from "vitest";
import { deploymentTargets } from "@/server/deployment-targets";

it("detects stale protected tooling checksums without deployment credentials", () => {
  const workflow = readFileSync(".github/workflows/staging.yml", "utf8");
  const block = workflow.match(
    /sha256sum --check <<'CHECKSUMS'\n((?: {10}[^\n]+\n)+) {10}CHECKSUMS/,
  )?.[1];
  if (!block) throw new Error("Missing staging tooling checksums");
  const lines = block
    .trim()
    .split("\n")
    .map((line) => line.trim());
  expect(lines.map((line) => line.slice(66))).toEqual(["package.json", "bun.lock", "bunfig.toml"]);
  const verify = (input: string) => spawnSync("sha256sum", ["--check"], { input }).status;
  expect(verify(lines.join("\n") + "\n")).toBe(0);
  const stale = [...lines];
  stale[0] = `${"0".repeat(64)}  package.json`;
  expect(verify(stale.join("\n") + "\n")).not.toBe(0);
});

it("disables setup-node automatic package caching in CI and staging", () => {
  for (const path of [".github/workflows/ci.yml", ".github/workflows/staging.yml"]) {
    const workflow = readFileSync(path, "utf8");
    const setups = workflow.match(
      /- uses: actions\/setup-node@[^\n]+\n\s+with:\n\s+node-version: "26\.13\.1"\n\s+package-manager-cache: false/g,
    );
    expect(setups?.length).toBe(path.endsWith("ci.yml") ? 1 : 2);
    expect(workflow.match(/- uses: actions\/setup-node@/g)?.length).toBe(setups?.length);
  }
});

it("downloads the expected artifact ID directly into the verified directory", () => {
  const workflow = readFileSync(".github/workflows/staging.yml", "utf8");
  expect(workflow).toMatch(
    /artifact-ids: \$\{\{ needs\.build\.outputs\.artifact_id \}\}\s+path: \$\{\{ runner\.temp \}\}\/download\s+merge-multiple: true/,
  );
  expect(workflow).toContain('"$RUNNER_TEMP/download/staging.tar.gz"');
});

it("uses the staging artifact Actions in a secret-free PR verification workflow", () => {
  const staging = readFileSync(".github/workflows/staging.yml", "utf8");
  const verification = readFileSync(".github/workflows/artifact-verification.yml", "utf8");
  expect(verification).toMatch(/on:\s+pull_request:/);
  expect(verification).not.toMatch(/secrets\.|environment:|workflow_call|wrangler deploy/);
  for (const action of ["checkout", "setup-node", "upload-artifact", "download-artifact"]) {
    const pattern = new RegExp(`actions/${action}@([0-9a-f]{40})`, "g");
    const stagingPins = [...staging.matchAll(pattern)].map((match) => match[1]);
    const verificationPins = [...verification.matchAll(pattern)].map((match) => match[1]);
    expect(stagingPins.length).toBeGreaterThan(0);
    expect(verificationPins.length).toBeGreaterThan(0);
    expect(new Set([...stagingPins, ...verificationPins]).size).toBe(1);
  }
  expect(verification).toContain("artifact-ids: ${{ needs.build.outputs.artifact_id }}");
  expect(verification).toContain(
    'python3 scripts/staging-artifact.py restore "$SOURCE_SHA" "$ARCHIVE_SHA256"',
  );
});

it("fails the unique artifact gate unless both prerequisite jobs succeed", () => {
  const workflow = readFileSync(".github/workflows/artifact-verification.yml", "utf8");
  expect(workflow).toMatch(
    /name: vellora-artifact-transfer\s+needs: \[build, verify\]\s+if: \$\{\{ always\(\) \}\}/,
  );
  expect(workflow).toContain("BUILD_RESULT: ${{ needs.build.result }}");
  expect(workflow).toContain("VERIFY_RESULT: ${{ needs.verify.result }}");
  const guard = workflow.match(
    /- name: Require both artifact jobs to succeed[\s\S]*?run: \|\n((?: {10}.+\n)+)/,
  )?.[1];
  if (!guard) throw new Error("Missing artifact gate guard");
  const run = (build: string, verify: string) =>
    spawnSync("bash", ["-c", guard], {
      env: { ...process.env, BUILD_RESULT: build, VERIFY_RESULT: verify },
    }).status;
  expect(run("success", "success")).toBe(0);
  for (const status of ["failure", "skipped", "cancelled", ""]) {
    expect(run(status, "success")).not.toBe(0);
    expect(run("success", status)).not.toBe(0);
  }
});

it("keeps both staging job guards aligned with the reviewed repository", () => {
  const workflow = readFileSync(".github/workflows/staging.yml", "utf8");
  expect(
    workflow.split(`github.repository == '${deploymentTargets.github.repository}'`),
  ).toHaveLength(3);
});

it("restricts manual smoke to the trusted main dispatch without deploy credentials", () => {
  const workflow = readFileSync(".github/workflows/staging-smoke.yml", "utf8");
  expect(workflow).toMatch(/on:\s+workflow_dispatch:\s+permissions:/);
  expect(workflow).toContain("github.event_name == 'workflow_dispatch'");
  expect(workflow).toContain(`github.repository == '${deploymentTargets.github.repository}'`);
  expect(workflow).toContain("github.ref == 'refs/heads/main'");
  expect(workflow).toContain('test "$GITHUB_EVENT_NAME" = workflow_dispatch');
  expect(workflow).toContain(`test "$GITHUB_REPOSITORY" = ${deploymentTargets.github.repository}`);
  expect(workflow).toContain('test "$GITHUB_REF" = refs/heads/main');
  expect(workflow).toMatch(
    /environment: staging\s+concurrency:\s+group: vellora-staging\s+cancel-in-progress: false/,
  );
  expect(workflow).toContain("bun run scripts/smoke-access.ts");
  expect(workflow).not.toContain("CLOUDFLARE_API_TOKEN");
  expect(workflow).not.toContain("STAGING_DEPLOY_ENABLED");
  expect(workflow).not.toMatch(
    /workflow_call|pull_request|inputs:|wrangler|bun install|bun run build/,
  );
});

it("fails the case-sensitive guard for non-main or untrusted events and repositories", () => {
  const workflow = readFileSync(".github/workflows/staging-smoke.yml", "utf8");
  const guard = workflow.match(
    /- name: Require exact trusted dispatch\s+run: \|\n((?: {10}.+\n)+)/,
  )?.[1];
  expect(guard).toBeDefined();
  if (!guard) throw new Error("Missing dispatch guard");
  const base = {
    GITHUB_EVENT_NAME: "workflow_dispatch",
    GITHUB_REPOSITORY: deploymentTargets.github.repository,
    GITHUB_REF: "refs/heads/main",
  };
  const run = (changes: Record<string, string>) =>
    spawnSync("bash", ["-c", guard], { env: { ...process.env, ...base, ...changes } }).status;
  expect(run({})).toBe(0);
  expect(run({ GITHUB_EVENT_NAME: "pull_request" })).not.toBe(0);
  expect(run({ GITHUB_REF: "refs/heads/feature" })).not.toBe(0);
  expect(run({ GITHUB_REF: "refs/heads/MAIN" })).not.toBe(0);
  expect(run({ GITHUB_REPOSITORY: "fork/vellora" })).not.toBe(0);
});
