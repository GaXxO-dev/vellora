import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const validator = resolve("scripts/validate-commit.ts");
const bun = process.execPath;

function test(name: string, check: () => void) {
  check();
  console.log(`PASS ${name}`);
}

function run(...args: string[]) {
  return spawnSync(bun, [validator, ...args], { encoding: "utf8" });
}

test("accepts curated Unicode Gitmoji, optional scopes, and variation selectors", () => {
  for (const subject of [
    "✨ Add furniture",
    "🐛 (cart): Fix quantity",
    "⚡️ Optimize queries",
    "⚡ Optimize queries",
  ]) {
    assert.equal(run("--subject", subject).status, 0, subject);
  }
});

test("rejects invalid PR titles without interpreting shell metacharacters", () => {
  for (const subject of [
    "Add furniture",
    ":sparkles: Add furniture",
    "🤖 Add furniture",
    "✨ (Cart): Add furniture",
    "✨ add furniture",
    "✨ Add furniture.",
    "✨ Add furniture ",
    "✨ Add furniture\n🐛 Fix another",
    "✨ $(touch /not-executed)",
  ]) {
    assert.equal(run("--subject", subject).status, 1, subject);
  }
});

test("reads only the commit message subject from a file", () => {
  const dir = mkdtempSync(join(tmpdir(), "vellora-gitmoji-"));
  try {
    const file = join(dir, "message");
    writeFileSync(file, "✅ (ci): Cover validator\n\nA body is allowed.\n");
    assert.equal(run("--file", file).status, 0);
    writeFileSync(file, "invalid subject\n\n✨ Add a valid-looking body\n");
    assert.equal(run("--file", file).status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("validates an empty new-commit range without examining older history", () => {
  const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  const result = run("--range", `${head}..${head}`);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Validated 0 commit subject/);
});

test("rejects a range if any newly introduced subject is invalid", () => {
  const dir = mkdtempSync(join(tmpdir(), "vellora-gitmoji-range-"));
  try {
    const git = join(dir, "git");
    writeFileSync(git, '#!/bin/sh\nprintf "%s\\n" "✨ Add furniture" "invalid subject"\n');
    chmodSync(git, 0o755);
    const result = spawnSync(bun, [validator, "--range", "aaaaaaa..bbbbbbb"], {
      encoding: "utf8",
      env: { ...process.env, PATH: `${dir}:${process.env.PATH ?? ""}` },
    });
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /invalid subject/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects malformed or option-like ranges and missing arguments", () => {
  for (const range of ["main..HEAD", "--all", "1234567..1234567;echo injected"]) {
    assert.notEqual(run("--range", range).status, 0, range);
  }
  assert.equal(run("--subject").status, 2);
  assert.equal(run("--subject", "✨ Add furniture", "extra").status, 2);
});
