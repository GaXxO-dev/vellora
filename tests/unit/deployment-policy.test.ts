import { describe, expect, it } from "vitest";
import {
  assertCurrentSha,
  assertStagingEligibility,
  assertTrustedPullRequest,
  cleanupName,
} from "../../src/server/deployment-policy";

const sha = "a".repeat(40);
const trusted = {
  number: 12,
  state: "open",
  repository: "GaXxO-dev/vellora",
  headRepository: "GaXxO-dev/vellora",
  author: "GaXxO-dev",
  allowedAuthor: "GaXxO-dev",
  expectedSha: sha,
  currentSha: sha,
};

describe("deployment orchestration policy", () => {
  it("only allows explicitly enabled successful current main pushes", () => {
    const staging = {
      repository: "GaXxO-dev/vellora",
      event: "push",
      ref: "refs/heads/main",
      enabled: "true",
      checks: "success",
      sha,
      currentMainSha: sha,
    };
    expect(() => assertStagingEligibility(staging)).not.toThrow();
    for (const change of [
      { repository: "fork/vellora" },
      { event: "pull_request" },
      { ref: "refs/heads/feature" },
      { enabled: "TRUE" },
      { enabled: "" },
      { checks: "failure" },
      { currentMainSha: "b".repeat(40) },
    ]) {
      expect(() => assertStagingEligibility({ ...staging, ...change })).toThrow();
    }
  });
  it("accepts only a current owner-authored same-repository open PR", () => {
    expect(assertTrustedPullRequest(trusted)).toBe("pr-12");
    for (const change of [
      { headRepository: "fork/vellora" },
      { author: "stranger" },
      { allowedAuthor: "stranger" },
      { state: "closed" },
      { repository: "other/vellora" },
    ])
      expect(() => assertTrustedPullRequest({ ...trusted, ...change })).toThrow();
  });
  it("rejects stale and malformed SHAs", () => {
    expect(() => assertCurrentSha(sha, "b".repeat(40))).toThrow();
    expect(() => assertCurrentSha("abc", "abc")).toThrow();
    expect(() => assertCurrentSha(sha, sha)).not.toThrow();
  });
  it("derives cleanup names only for a closed PR and dedicated parent", () => {
    const target = {
      repository: "GaXxO-dev/vellora",
      worker: "vellora-preview",
      state: "closed",
      number: 12,
    };
    expect(cleanupName(target)).toBe("pr-12");
    for (const change of [
      { worker: "vellora" },
      { state: "open" },
      { repository: "other/vellora" },
      { number: 0 },
      { number: "../1" },
    ])
      expect(() => cleanupName({ ...target, ...change })).toThrow();
  });
});
