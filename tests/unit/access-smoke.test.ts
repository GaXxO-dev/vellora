import { expect, it, vi } from "vitest";
import { smokeAccess } from "../../src/server/access-smoke";

const origin = "https://vellora-staging.alvarourenacarrillo11.workers.dev";
const accessHost = "example.cloudflareaccess.com";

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
    if (url.pathname.startsWith("/session-smoke/") || url.pathname === "/api/session-smoke")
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

it("rejects unapproved hosts and a denial redirect to another host", async () => {
  const request = fakeFetch();
  await expect(
    smokeAccess("https://evil.example", accessHost, "id", "secret", request),
  ).rejects.toThrow();
  await expect(
    smokeAccess(
      "https://other.alvarourenacarrillo11.workers.dev",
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
