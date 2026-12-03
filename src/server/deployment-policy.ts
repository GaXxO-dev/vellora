import { deploymentTargets } from "./deployment-targets";

/** Pure checks for deployment orchestration. GitHub API data must be fresh. */
export function previewName(number: unknown): string {
  if (typeof number !== "number" || !Number.isSafeInteger(number) || number < 1) {
    throw new Error("Invalid PR number");
  }
  return `pr-${number}`;
}

export function assertTrustedPullRequest(input: {
  number: unknown;
  state: string;
  repository: string;
  headRepository: string;
  author: string;
  allowedAuthor: string;
  expectedSha: string;
  currentSha: string;
}): string {
  const name = previewName(input.number);
  if (
    input.repository !== deploymentTargets.github.repository ||
    input.headRepository !== input.repository ||
    input.author !== input.allowedAuthor ||
    input.allowedAuthor !== deploymentTargets.github.owner ||
    input.state !== "open"
  ) {
    throw new Error("Untrusted or closed PR");
  }
  assertCurrentSha(input.expectedSha, input.currentSha);
  return name;
}

export function assertCurrentSha(expected: string, actual: string): void {
  if (!/^[0-9a-f]{40}$/.test(expected) || expected !== actual) {
    throw new Error("Stale or invalid SHA");
  }
}

/** Defense in depth only; the workflow must independently enforce these gates. */
export function assertStagingEligibility(input: {
  repository: string;
  event: string;
  ref: string;
  enabled: string;
  checks: string;
  sha: string;
  currentMainSha: string;
}): void {
  if (
    input.repository !== deploymentTargets.github.repository ||
    input.event !== "push" ||
    input.ref !== "refs/heads/main" ||
    input.enabled !== "true" ||
    input.checks !== "success"
  ) {
    throw new Error("Ineligible staging deployment");
  }
  assertCurrentSha(input.sha, input.currentMainSha);
}

export function cleanupName(input: {
  number: unknown;
  repository: string;
  state: string;
  worker: string;
}): string {
  if (
    input.repository !== deploymentTargets.github.repository ||
    input.state !== "closed" ||
    input.worker !== deploymentTargets.workers.proposedPreview
  ) {
    throw new Error("Unsafe cleanup target");
  }
  return previewName(input.number);
}
