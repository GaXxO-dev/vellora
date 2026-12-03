import { deploymentTargets } from "./deployment-targets";

type Fetcher = typeof fetch;

/** Service credentials never follow redirects and are sent only to the approved origin. */
export async function smokeAccess(
  origin: string,
  accessHost: string,
  clientId: string,
  clientSecret: string,
  request: Fetcher = fetch,
): Promise<void> {
  const url = new URL(origin);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    url.origin !== deploymentTargets.stagingOrigin ||
    !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(accessHost) ||
    !clientId ||
    !clientSecret
  )
    throw new Error("Invalid smoke target or credentials");

  async function assertDenied(path: string, method = "GET") {
    const denied = await request(new URL(path, url), { method, redirect: "manual" });
    const location = denied.headers.get("location");
    const login = location ? new URL(location) : null;
    if (
      denied.status !== 302 ||
      !login ||
      login.protocol !== "https:" ||
      login.hostname !== accessHost
    ) {
      throw new Error("Unauthenticated Access denial was not verified");
    }
  }
  for (const path of [
    "/",
    "/api/health",
    "/api/not-a-route",
    "/nonexistent-page",
    "/session-smoke/astro",
    "/session-smoke/session",
    "/api/session-smoke",
  ])
    await assertDenied(path);
  for (const path of ["/session-smoke/astro", "/session-smoke/session", "/api/session-smoke"])
    await assertDenied(path, "POST");
  const headers = { "CF-Access-Client-Id": clientId, "CF-Access-Client-Secret": clientSecret };
  async function get(path: string, status: number, contentType: string, dynamic = true) {
    const response = await request(new URL(path, url), { headers, redirect: "manual" });
    const cache = response.headers.get("cache-control") ?? "";
    if (
      response.status !== status ||
      !response.headers.get("content-type")?.includes(contentType) ||
      !response.headers.get("x-robots-tag")?.includes("noindex") ||
      response.headers.get("x-content-type-options") !== "nosniff" ||
      (dynamic
        ? !cache.includes("private") || !cache.includes("no-store")
        : !cache.includes("immutable"))
    )
      throw new Error(`Smoke check failed: ${path}`);
    return response;
  }
  const home = await get("/", 200, "text/html");
  const html = await home.text();
  const asset = html.match(/(?:src|href)="(\/_astro\/[a-zA-Z0-9_.-]+)"/)?.[1];
  if (!asset) throw new Error("No static asset found");
  await assertDenied(asset);
  await get(asset, 200, asset.endsWith(".css") ? "text/css" : "javascript", false);
  const health = await get("/api/health", 200, "application/json");
  if (((await health.json()) as { status?: unknown }).status !== "ok")
    throw new Error("Health check failed");
  await get("/api/not-a-route", 404, "application/json");
  await get("/nonexistent-page", 404, "text/html");
  for (const path of ["/session-smoke/astro", "/session-smoke/session", "/api/session-smoke"]) {
    for (const method of ["GET", "POST"]) {
      const response = await request(new URL(path, url), { headers, method, redirect: "manual" });
      if (response.status !== 404) throw new Error("Test-only route is available");
    }
  }
}
