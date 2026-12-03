import { createHash } from "node:crypto";
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";

const script = resolve("scripts/staging-artifact.py");
const temporary: string[] = [];
const sha = "a".repeat(40);

function run(cwd: string, ...args: string[]) {
  return spawnSync("python3", [script, ...args], { cwd, encoding: "utf8" });
}

function fixture() {
  const root = mkdtempSync(
    join(existsSync("/tmp/opencode") ? "/tmp/opencode" : tmpdir(), "vellora-artifact-"),
  );
  temporary.push(root);
  mkdirSync(join(root, "dist/server"), { recursive: true });
  mkdirSync(join(root, "dist/client"), { recursive: true });
  writeFileSync(join(root, "dist/server/entry.mjs"), "worker");
  writeFileSync(join(root, "dist/server/wrangler.json"), "{}");
  writeFileSync(join(root, "dist/client/_headers"), "headers");
  expect(run(root, "create", sha, "build.tar.gz").status).toBe(0);
  return root;
}

function digest(root: string) {
  return createHash("sha256")
    .update(readFileSync(join(root, "build.tar.gz")))
    .digest("hex");
}

function restore(root: string, expectedSha = sha, expectedDigest = digest(root)) {
  mkdirSync(join(root, "out"), { recursive: true });
  return run(root, "restore", expectedSha, expectedDigest, "build.tar.gz", "out");
}

afterEach(() => {
  for (const root of temporary.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("staging artifact", () => {
  it("round trips the expected source and complete files", () => {
    const root = fixture();
    expect(restore(root).status).toBe(0);
    expect(readFileSync(join(root, "out/dist/server/entry.mjs"), "utf8")).toBe("worker");
  });

  it("rejects a wrong digest and a mismatched source SHA", () => {
    const first = fixture();
    expect(restore(first, sha, "b".repeat(64)).status).not.toBe(0);
    const second = fixture();
    expect(restore(second, "b".repeat(40)).status).not.toBe(0);
  });

  it("rejects changed file content even when the archive digest is recomputed", () => {
    const root = fixture();
    const modify = `
import io, sys, tarfile
p = sys.argv[1]
with tarfile.open(p, "r:gz") as t:
    items = [(i, t.extractfile(i).read()) for i in t]
with tarfile.open(p, "w:gz") as t:
    for i, data in items:
        if i.name == "dist/server/entry.mjs":
            data = b"changed"
            i.size = len(data)
        t.addfile(i, io.BytesIO(data))
`;
    expect(spawnSync("python3", ["-c", modify, join(root, "build.tar.gz")]).status).toBe(0);
    expect(restore(root).status).not.toBe(0);
  });

  it.each(["../escape", "/absolute", "dist/server/link", "dist/server/entry.mjs"])(
    "rejects malicious or duplicate archive entry %s",
    (name) => {
      const root = fixture();
      const modify = `
import io, sys, tarfile
p, name = sys.argv[1:]
with tarfile.open(p, "r:gz") as t:
    items = [(i, t.extractfile(i).read()) for i in t]
with tarfile.open(p, "w:gz") as t:
    for i, data in items: t.addfile(i, io.BytesIO(data))
    i = tarfile.TarInfo(name)
    if name.endswith("/link"):
        i.type = tarfile.SYMTYPE
        i.linkname = "../../outside"
        t.addfile(i)
    else:
        i.size = 1
        t.addfile(i, io.BytesIO(b"x"))
`;
      expect(spawnSync("python3", ["-c", modify, join(root, "build.tar.gz"), name]).status).toBe(0);
      expect(restore(root).status).not.toBe(0);
    },
  );

  it("rejects secret-like or symbolic-link input files", () => {
    const root = fixture();
    writeFileSync(join(root, "dist/client/.env"), "never package");
    expect(run(root, "create", sha, "other.tar.gz").status).not.toBe(0);
    rmSync(join(root, "dist/client/.env"));
    symlinkSync("/etc/passwd", join(root, "dist/client/link"));
    expect(run(root, "create", sha, "other.tar.gz").status).not.toBe(0);
  });
});
