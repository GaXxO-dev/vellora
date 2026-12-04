import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("Preview KV probe build gate", () => {
  const id = "ad0b6f9c-10ec-4c64-b27a-3379b58e50d1";

  it("rejects missing, invalid, expired or overlong settings before building", () => {
    const now = Date.now();
    const cases = [
      { expires: "", id },
      { expires: "invalid", id },
      { expires: String(now - 60_000), id },
      { expires: String(now + 2 * 60 * 60 * 1000), id },
      { expires: String(now + 30 * 60 * 1000), id: "" },
      { expires: String(now + 30 * 60 * 1000), id: "not-a-uuid" },
    ];

    for (const fixture of cases) {
      const result = spawnSync("bun", ["run", "astro", "build"], {
        encoding: "utf8",
        env: {
          ...process.env,
          VELLORA_PREVIEW_KV_PROBE: "1",
          VELLORA_PREVIEW_KV_PROBE_EXPIRES: fixture.expires,
          VELLORA_PREVIEW_KV_PROBE_ID: fixture.id,
        },
      });
      expect(result.error).toBeUndefined();
      expect(result.status).not.toBe(0);
      expect(result.stderr).toMatch(/Preview KV probe (expiry|ID)/);
    }
  }, 30_000);
});
