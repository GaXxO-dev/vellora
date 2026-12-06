import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { formatSmokeDiagnostic, smokeAccess, type SmokeDiagnostic } from "@/server/access-smoke";
import { deploymentTargets } from "@/server/deployment-targets";

const origin = deploymentTargets.stagingOrigin;
const accessHost = "example.cloudflareaccess.com";

it("loads the actual smoke entrypoint without installed dependencies", () => {
  const directory = mkdtempSync(join(tmpdir(), "vellora-alias-smoke-"));
  try {
    mkdirSync(join(directory, "scripts"));
    mkdirSync(join(directory, "src/server"), { recursive: true });
    for (const file of [
      "tsconfig.json",
      "package.json",
      "scripts/smoke-access.ts",
      "src/server/access-smoke.ts",
      "src/server/deployment-targets.ts",
    ]) {
      cpSync(file, join(directory, file));
    }
    const result = spawnSync("bun", ["run", "scripts/smoke-access.ts"], {
      cwd: directory,
      encoding: "utf8",
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        APP_ENV: "test",
        APP_MODE: "demo",
        PAYMENTS_MODE: "fake",
        EMAIL_MODE: "demo",
      },
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout)).toMatchObject({
      check: "configuration",
      result: "fail",
      code: "INVALID_SMOKE_CONFIGURATION",
    });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

it("keeps the independently reviewed staging trust anchor", () => {
  expect(origin).toBe("https://vellora-staging.alvarourenacarrillo11.workers.dev");
});

function fakeFetch() {
  return vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (!init?.headers)
      return new Response(null, {
        status: 302,
        headers: { location: `https://${accessHost}/login` },
      });
    const common = { "x-robots-tag": "noindex", "x-content-type-options": "nosniff" };
    if (url.pathname === "/")
      return new Response('<script src="/_astro/app.js"></script>', {
        headers: { ...common, "content-type": "text/html", "cache-control": "private, no-store" },
      });
    if (url.pathname === "/_astro/app.js")
      return new Response("ok", {
        headers: { ...common, "content-type": "text/javascript", "cache-control": "immutable" },
      });
    if (url.pathname === "/api/health")
      return Response.json(
        { status: "ok" },
        { headers: { ...common, "cache-control": "private, no-store" } },
      );
    if (url.pathname === "/api/readiness")
      return Response.json(
        { status: "ready" },
        { headers: { ...common, "cache-control": "private, no-store" } },
      );
    if (
      url.pathname.startsWith("/session-smoke/") ||
      url.pathname === "/api/session-smoke" ||
      url.pathname === "/api/db-smoke" ||
      url.pathname === "/db-smoke"
    )
      return new Response(null, { status: 404 });
    return new Response("not found", {
      status: 404,
      headers: {
        ...common,
        "content-type": url.pathname.startsWith("/api/") ? "application/json" : "text/html",
        "cache-control": "private, no-store",
      },
    });
  }) as unknown as typeof fetch;
}

it("checks Access and authenticated responses without following redirects", async () => {
  const request = fakeFetch();
  await expect(smokeAccess(origin, accessHost, "id", "secret", request)).resolves.toBeUndefined();
  for (const [url, options] of vi.mocked(request).mock.calls) {
    expect(new URL(url instanceof Request ? url.url : url).origin).toBe(origin);
    expect(options?.redirect).toBe("manual");
  }
});

it("rejects unavailable or malformed database readiness", async () => {
  for (const response of [
    () => new Response(null, { status: 503 }),
    () =>
      Response.json(
        { status: "unavailable" },
        {
          headers: {
            "x-robots-tag": "noindex",
            "x-content-type-options": "nosniff",
            "cache-control": "private, no-store",
          },
        },
      ),
  ]) {
    const normal = fakeFetch();
    const request = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : input);
      if (init?.headers && url.pathname === "/api/readiness") return response();
      return normal(input, init);
    }) as unknown as typeof fetch;
    await expect(smokeAccess(origin, accessHost, "id", "secret", request)).rejects.toThrow();
  }
});

it.each([true, false])(
  "rejects an exposed Astro D1 test route (authenticated: %s)",
  async (authenticated) => {
    const normal = fakeFetch();
    const request = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : input);
      if (url.pathname === "/db-smoke" && Boolean(init?.headers) === authenticated) {
        return new Response("unexpected", { status: 200 });
      }
      return normal(input, init);
    }) as unknown as typeof fetch;
    await expect(smokeAccess(origin, accessHost, "id", "secret", request)).rejects.toThrow();
  },
);

it("rejects unapproved hosts and a denial redirect to another host", async () => {
  const request = fakeFetch();
  await expect(
    smokeAccess("https://evil.example", accessHost, "id", "secret", request),
  ).rejects.toThrow();
  await expect(
    smokeAccess(
      `https://other.${new URL(origin).hostname.split(".").slice(1).join(".")}`,
      accessHost,
      "id",
      "secret",
      request,
    ),
  ).rejects.toThrow();
  expect(request).not.toHaveBeenCalled();
  const redirect = vi.fn(
    async () => new Response(null, { status: 302, headers: { location: "https://evil.example" } }),
  ) as unknown as typeof fetch;
  await expect(smokeAccess(origin, accessHost, "id", "secret", redirect)).rejects.toThrow();
  expect(redirect).toHaveBeenCalledTimes(1);
});

it("rejects an unprotected API even when the homepage is protected", async () => {
  const normal = fakeFetch();
  const mixed = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.pathname === "/api/health" && !init?.headers) return new Response("public");
    return normal(input, init);
  }) as unknown as typeof fetch;
  await expect(smokeAccess(origin, accessHost, "id", "secret", mixed)).rejects.toThrow();
  expect(vi.mocked(mixed).mock.calls.every(([, options]) => !options?.headers)).toBe(true);
});

it("rejects an unauthenticated POST that bypasses Access", async () => {
  const normal = fakeFetch();
  const mixed = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    if (init?.method === "POST" && !init.headers) return new Response("public");
    return normal(input, init);
  }) as unknown as typeof fetch;
  await expect(smokeAccess(origin, accessHost, "id", "secret", mixed)).rejects.toThrow();
  expect(vi.mocked(mixed).mock.calls.every(([, options]) => !options?.headers)).toBe(true);
});

it("reports invalid configuration before making any request", async () => {
  const request = fakeFetch();
  const diagnostics: SmokeDiagnostic[] = [];
  await expect(
    smokeAccess("not-a-url", accessHost, "id", "secret", request, (d) => diagnostics.push(d)),
  ).rejects.toThrow();
  expect(diagnostics).toEqual([
    { check: "configuration", result: "fail", code: "INVALID_SMOKE_CONFIGURATION" },
  ]);
  expect(request).not.toHaveBeenCalled();
});

it.each([401, 403])("reports authenticated Access denial status %i safely", async (status) => {
  const normal = fakeFetch();
  const request = vi.fn(async (input: string | URL | Request, init?: RequestInit) =>
    init?.headers ? new Response("sensitive body", { status }) : normal(input, init),
  ) as unknown as typeof fetch;
  const diagnostics: SmokeDiagnostic[] = [];
  await expect(
    smokeAccess(origin, accessHost, "synthetic-client-id", "synthetic-secret", request, (d) =>
      diagnostics.push(d),
    ),
  ).rejects.toThrow();
  expect(diagnostics.at(-1)).toEqual({
    check: "authenticated_home",
    result: "fail",
    code: "AUTHENTICATED_REQUEST_DENIED",
    expectedStatus: 200,
    actualStatus: status,
  });
  expect(diagnostics.some((d) => d.check === "unauthenticated_home" && d.result === "pass")).toBe(
    true,
  );
  const output = diagnostics.map(formatSmokeDiagnostic).join("\n");
  expect(output).not.toContain("synthetic-secret");
  expect(output).not.toContain("synthetic-client-id");
  expect(output).not.toContain("sensitive body");
});

it.each([
  [
    "unexpected redirect",
    new Response(null, { status: 302, headers: { location: "https://evil.example/secret" } }),
    "UNEXPECTED_HTTP_STATUS",
  ],
  [
    "missing security header",
    new Response("body", {
      headers: { "content-type": "text/html", "cache-control": "private, no-store" },
    }),
    "MISSING_SECURITY_HEADER",
  ],
  [
    "invalid cache",
    new Response("body", {
      headers: {
        "content-type": "text/html",
        "x-robots-tag": "noindex",
        "x-content-type-options": "nosniff",
        "cache-control": "public",
      },
    }),
    "INVALID_CACHE_POLICY",
  ],
  [
    "invalid content type",
    new Response("body", { headers: { "content-type": "application/json" } }),
    "INVALID_CONTENT_TYPE",
  ],
  [
    "missing static asset",
    new Response("sensitive html", {
      headers: {
        "content-type": "text/html",
        "x-robots-tag": "noindex",
        "x-content-type-options": "nosniff",
        "cache-control": "private, no-store",
      },
    }),
    "STATIC_ASSET_NOT_FOUND",
  ],
] as const)("reports %s without response data", async (_label, response, code) => {
  const normal = fakeFetch();
  const request = vi.fn(async (input: string | URL | Request, init?: RequestInit) =>
    init?.headers ? response : normal(input, init),
  ) as unknown as typeof fetch;
  const diagnostics: SmokeDiagnostic[] = [];
  await expect(
    smokeAccess(origin, accessHost, "id", "secret", request, (d) => diagnostics.push(d)),
  ).rejects.toThrow();
  expect(diagnostics.at(-1)?.code).toBe(code);
  const output = diagnostics.map(formatSmokeDiagnostic).join("\n");
  expect(output).not.toContain("evil.example");
  expect(output).not.toContain("sensitive html");
});

it("reports invalid health payload without exposing its contents", async () => {
  const normal = fakeFetch();
  const request = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (init?.headers && url.pathname === "/api/health")
      return Response.json(
        { status: "secret-health-value" },
        {
          headers: {
            "x-robots-tag": "noindex",
            "x-content-type-options": "nosniff",
            "cache-control": "private, no-store",
          },
        },
      );
    return normal(input, init);
  }) as unknown as typeof fetch;
  const diagnostics: SmokeDiagnostic[] = [];
  await expect(
    smokeAccess(origin, accessHost, "id", "secret", request, (d) => diagnostics.push(d)),
  ).rejects.toThrow();
  expect(diagnostics.at(-1)?.code).toBe("INVALID_HEALTH_RESPONSE");
  expect(diagnostics.map(formatSmokeDiagnostic).join("\n")).not.toContain("secret-health-value");
});

it.each([
  ["not-private, no-store-disabled", "noindex", "INVALID_CACHE_POLICY"],
  ["private, no-store, public", "noindex", "INVALID_CACHE_POLICY"],
  ['example="x, private, no-store, y", max-age=3600', "noindex", "INVALID_CACHE_POLICY"],
  ["private, no-store=disabled", "noindex", "INVALID_CACHE_POLICY"],
  ["private, no-store", "not-noindex", "MISSING_SECURITY_HEADER"],
] as const)("rejects misleading policy headers", async (cache, robots, code) => {
  const normal = fakeFetch();
  const request = vi.fn(async (input: string | URL | Request, init?: RequestInit) =>
    init?.headers
      ? new Response("body", {
          headers: {
            "content-type": "text/html",
            "x-robots-tag": robots,
            "x-content-type-options": "nosniff",
            "cache-control": cache,
          },
        })
      : normal(input, init),
  ) as unknown as typeof fetch;
  const diagnostics: SmokeDiagnostic[] = [];
  await expect(
    smokeAccess(origin, accessHost, "id", "secret", request, (d) => diagnostics.push(d)),
  ).rejects.toThrow();
  expect(diagnostics.at(-1)?.code).toBe(code);
});

it("accepts valid case-insensitive directives in a different order", async () => {
  const normal = fakeFetch();
  const request = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (init?.headers && url.pathname === "/")
      return new Response('<script src="/_astro/app.js"></script>', {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "x-robots-tag": "NOINDEX, nofollow",
          "x-content-type-options": "nosniff",
          "cache-control": "No-Store, Private",
        },
      });
    return normal(input, init);
  }) as unknown as typeof fetch;
  await expect(smokeAccess(origin, accessHost, "id", "secret", request)).resolves.toBeUndefined();
});

it("reports an available test-only route without logging its response", async () => {
  const normal = fakeFetch();
  const request = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (init?.headers && url.pathname === "/api/session-smoke")
      return new Response("private response", { status: 200 });
    return normal(input, init);
  }) as unknown as typeof fetch;
  const diagnostics: SmokeDiagnostic[] = [];
  await expect(
    smokeAccess(origin, accessHost, "id", "secret", request, (d) => diagnostics.push(d)),
  ).rejects.toThrow();
  expect(diagnostics.at(-1)?.code).toBe("TEST_ROUTE_AVAILABLE");
  expect(diagnostics.map(formatSmokeDiagnostic).join("\n")).not.toContain("private response");
});

it("reports network failure without exception messages", async () => {
  const request = vi.fn(async () => {
    throw new Error("sensitive exception");
  }) as unknown as typeof fetch;
  const diagnostics: SmokeDiagnostic[] = [];
  await expect(
    smokeAccess(origin, accessHost, "id", "secret", request, (d) => diagnostics.push(d)),
  ).rejects.toThrow();
  expect(diagnostics.at(-1)?.code).toBe("NETWORK_ERROR");
  expect(diagnostics.map(formatSmokeDiagnostic).join("\n")).not.toContain("sensitive exception");
});

it("serializes only allowlisted diagnostic fields and fails safely for unknown objects", () => {
  const output = formatSmokeDiagnostic({
    check: "authenticated_home",
    result: "fail",
    code: "AUTHENTICATED_REQUEST_DENIED",
    actualStatus: 403,
    extra: "synthetic-secret",
    expectedStatus: "synthetic-secret",
  });
  expect(output).not.toContain("synthetic-secret");
  expect(JSON.parse(output)).toEqual({
    check: "authenticated_home",
    result: "fail",
    code: "AUTHENTICATED_REQUEST_DENIED",
    actualStatus: 403,
  });
  expect(JSON.parse(formatSmokeDiagnostic({ check: "synthetic-secret", result: "fail" }))).toEqual({
    check: "internal",
    result: "fail",
    code: "INTERNAL_ERROR",
  });
});

it("CLI fails safely without displaying supplied configuration or credentials", () => {
  const child = spawnSync("bun", ["run", "scripts/smoke-access.ts"], {
    env: {
      ...process.env,
      SMOKE_ORIGIN: "https://synthetic-secret.invalid",
      ACCESS_TEAM_HOST: accessHost,
      CF_ACCESS_CLIENT_ID: "synthetic-client",
      CF_ACCESS_CLIENT_SECRET: "synthetic-secret",
    },
    encoding: "utf8",
  });
  expect(child.status).not.toBe(0);
  const output = child.stdout + child.stderr;
  expect(output).toContain("INVALID_SMOKE_CONFIGURATION");
  expect(output).not.toContain("synthetic-secret");
  expect(output).not.toContain("synthetic-client");
});
