import { env } from "cloudflare:workers";
import { describe, expect, it, vi } from "vitest";
import { api } from "@/server/api/routes";
import { previewKvProbe, previewKvProbeKey, previewKvProbeValue } from "@/server/preview-kv-probe";

describe("Preview KV runtime probe", () => {
  const future = Date.now() + 60_000;
  const id = "ad0b6f9c-10ec-4c64-b27a-3379b58e50d1";
  const otherId = "ad0b6f9c-10ec-4c64-b27a-3379b58e50d2";
  const key = previewKvProbeKey(id);
  const value = previewKvProbeValue(id);

  it("fails closed unless both the build and runtime environment opt in", async () => {
    for (const APP_ENV of ["production", "staging", "test", "local", undefined]) {
      expect(await previewKvProbe({ APP_ENV, SESSION: env.SESSION }, true, future, id)).toBe(
        "disabled",
      );
    }
    expect(
      await previewKvProbe({ APP_ENV: "preview", SESSION: env.SESSION }, false, future, id),
    ).toBe("disabled");
    expect(await previewKvProbe(undefined, true, future, id)).toBe("disabled");
    expect(
      await previewKvProbe({ APP_ENV: "preview", SESSION: env.SESSION }, true, future, ""),
    ).toBe("disabled");
    for (const expiresAt of [0, Date.now() - 1, NaN, Infinity, 1.5]) {
      expect(
        await previewKvProbe({ APP_ENV: "preview", SESSION: env.SESSION }, true, expiresAt, id),
      ).toBe("disabled");
    }
  });

  it("reads only the current run marker from the actual workerd KV binding", async () => {
    const fixture = { APP_ENV: "preview", SESSION: env.SESSION };
    await env.SESSION.put(previewKvProbeKey(otherId), previewKvProbeValue(otherId));
    expect(await previewKvProbe(fixture, true, future, id)).toBe("unavailable");
    await env.SESSION.put(key, previewKvProbeValue(otherId));
    expect(await previewKvProbe(fixture, true, future, id)).toBe("unavailable");
    await env.SESSION.put(key, value);
    expect(await previewKvProbe(fixture, true, future, id)).toBe("ready");
    await env.SESSION.delete(key);
    await env.SESSION.delete(previewKvProbeKey(otherId));
  });

  it("fails closed if the probe expires during the KV read", async () => {
    await env.SESSION.put(key, value);
    const now = vi.spyOn(Date, "now").mockReturnValueOnce(100).mockReturnValueOnce(200);
    try {
      expect(
        await previewKvProbe({ APP_ENV: "preview", SESSION: env.SESSION }, true, 200, id),
      ).toBe("disabled");
    } finally {
      now.mockRestore();
      await env.SESSION.delete(key);
    }
  });

  it("hides binding failures and denies the route in the ordinary build", async () => {
    expect(await previewKvProbe({ APP_ENV: "preview" }, true, future, id)).toBe("unavailable");
    const get = vi.spyOn(env.SESSION, "get").mockRejectedValueOnce(new Error("provider details"));
    expect(
      await previewKvProbe({ APP_ENV: "preview", SESSION: env.SESSION }, true, future, id),
    ).toBe("unavailable");
    get.mockRestore();
    const response = await api.request("http://localhost/api/preview-kv-probe", undefined, {
      ...env,
      APP_ENV: "preview",
    });
    expect(response.status).toBe(404);
  });
});
