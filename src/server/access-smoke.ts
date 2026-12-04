import { deploymentTargets } from "./deployment-targets";

type Fetcher = typeof fetch;

const checks = [
  "configuration",
  "unauthenticated_home",
  "unauthenticated_health",
  "unauthenticated_readiness",
  "unauthenticated_api_404",
  "unauthenticated_html_404",
  "unauthenticated_astro_get",
  "unauthenticated_session_get",
  "unauthenticated_api_session_get",
  "unauthenticated_api_db_get",
  "unauthenticated_astro_db_get",
  "unauthenticated_astro_post",
  "unauthenticated_session_post",
  "unauthenticated_api_session_post",
  "authenticated_home",
  "static_asset_discovery",
  "unauthenticated_asset",
  "authenticated_asset",
  "authenticated_health",
  "health_payload",
  "authenticated_readiness",
  "readiness_payload",
  "authenticated_api_404",
  "authenticated_html_404",
  "authenticated_astro_get",
  "authenticated_astro_post",
  "authenticated_session_get",
  "authenticated_session_post",
  "authenticated_api_session_get",
  "authenticated_api_session_post",
  "authenticated_api_db_get",
  "authenticated_astro_db_get",
  "internal",
] as const;
type SmokeCheck = (typeof checks)[number];
const codes = [
  "INVALID_SMOKE_CONFIGURATION",
  "UNAUTHENTICATED_ACCESS_NOT_DENIED",
  "AUTHENTICATED_REQUEST_DENIED",
  "UNEXPECTED_HTTP_STATUS",
  "INVALID_CONTENT_TYPE",
  "MISSING_SECURITY_HEADER",
  "INVALID_CACHE_POLICY",
  "STATIC_ASSET_NOT_FOUND",
  "INVALID_HEALTH_RESPONSE",
  "TEST_ROUTE_AVAILABLE",
  "NETWORK_ERROR",
  "INTERNAL_ERROR",
] as const;
type SmokeCode = (typeof codes)[number];

export type SmokeDiagnostic = {
  check: SmokeCheck;
  result: "pass" | "fail";
  code?: SmokeCode;
  expectedStatus?: number;
  actualStatus?: number;
  valid?: boolean;
};
type Reporter = (diagnostic: SmokeDiagnostic) => void;

/** Serialize only a closed vocabulary and bounded primitive fields. */
export function formatSmokeDiagnostic(value: unknown): string {
  const fallback = { check: "internal", result: "fail", code: "INTERNAL_ERROR" };
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return JSON.stringify(fallback);
  const item = value as Record<string, unknown>;
  if (
    typeof item.check !== "string" ||
    !checks.some((check) => check === item.check) ||
    (item.result !== "pass" && item.result !== "fail") ||
    (item.result === "fail" &&
      (typeof item.code !== "string" || !codes.some((c) => c === item.code))) ||
    (item.result === "pass" && item.code !== undefined)
  )
    return JSON.stringify(fallback);
  const safe: Record<string, string | number | boolean> = {
    check: item.check,
    result: item.result,
  };
  if (item.result === "fail") safe.code = item.code as string;
  for (const key of ["expectedStatus", "actualStatus"] as const) {
    const status = item[key];
    if (Number.isInteger(status) && typeof status === "number" && status >= 100 && status <= 599)
      safe[key] = status;
  }
  if (typeof item.valid === "boolean") safe.valid = item.valid;
  return JSON.stringify(safe);
}

/** Carries no request, response, URL, credentials, or exception details. */
export class SmokeFailure extends Error {
  constructor() {
    super("Smoke check failed");
    this.name = "SmokeFailure";
  }
}

/** Service credentials never follow redirects and are sent only to the approved origin. */
export async function smokeAccess(
  origin: string,
  accessHost: string,
  clientId: string,
  clientSecret: string,
  request: Fetcher = fetch,
  report: Reporter = () => {},
): Promise<void> {
  function fail(
    check: SmokeCheck,
    code: SmokeCode,
    status?: { expected: number; actual: number },
  ): never {
    report({
      check,
      result: "fail",
      code,
      ...(status ? { expectedStatus: status.expected, actualStatus: status.actual } : {}),
    });
    throw new SmokeFailure();
  }
  const pass = (check: SmokeCheck, status?: { expected: number; actual: number }) =>
    report({
      check,
      result: "pass",
      ...(status ? { expectedStatus: status.expected, actualStatus: status.actual } : {}),
    });

  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    fail("configuration", "INVALID_SMOKE_CONFIGURATION");
  }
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
    fail("configuration", "INVALID_SMOKE_CONFIGURATION");
  report({ check: "configuration", result: "pass", valid: true });

  async function fetchSafe(check: SmokeCheck, path: string, init: RequestInit): Promise<Response> {
    try {
      return await request(new URL(path, url), { ...init, redirect: "manual" });
    } catch {
      return fail(check, "NETWORK_ERROR");
    }
  }
  async function assertDenied(check: SmokeCheck, path: string, method = "GET") {
    const denied = await fetchSafe(check, path, { method });
    let login: URL | null = null;
    try {
      const location = denied.headers.get("location");
      login = location ? new URL(location) : null;
    } catch {
      // An invalid redirect location is an Access denial failure.
    }
    const status = { expected: 302, actual: denied.status };
    if (
      denied.status !== 302 ||
      !login ||
      login.protocol !== "https:" ||
      login.hostname !== accessHost
    )
      fail(check, "UNAUTHENTICATED_ACCESS_NOT_DENIED", status);
    pass(check, status);
  }
  const unauthenticated = [
    ["unauthenticated_home", "/", "GET"],
    ["unauthenticated_health", "/api/health", "GET"],
    ["unauthenticated_readiness", "/api/readiness", "GET"],
    ["unauthenticated_api_404", "/api/not-a-route", "GET"],
    ["unauthenticated_html_404", "/nonexistent-page", "GET"],
    ["unauthenticated_astro_get", "/session-smoke/astro", "GET"],
    ["unauthenticated_session_get", "/session-smoke/session", "GET"],
    ["unauthenticated_api_session_get", "/api/session-smoke", "GET"],
    ["unauthenticated_api_db_get", "/api/db-smoke", "GET"],
    ["unauthenticated_astro_db_get", "/db-smoke", "GET"],
    ["unauthenticated_astro_post", "/session-smoke/astro", "POST"],
    ["unauthenticated_session_post", "/session-smoke/session", "POST"],
    ["unauthenticated_api_session_post", "/api/session-smoke", "POST"],
  ] as const;
  for (const [check, path, method] of unauthenticated) await assertDenied(check, path, method);

  const headers = { "CF-Access-Client-Id": clientId, "CF-Access-Client-Secret": clientSecret };
  const directives = (value: string) => {
    const parts: string[] = [];
    let current = "";
    let quoted = false;
    let escaped = false;
    for (const char of value) {
      if (escaped) {
        escaped = false;
      } else if (quoted && char === "\\") {
        escaped = true;
      } else if (char === '"') {
        quoted = !quoted;
      } else if (char === "," && !quoted) {
        parts.push(current);
        current = "";
        continue;
      }
      current += char;
    }
    if (quoted || escaped) return { bare: new Set<string>(), names: new Set<string>() };
    parts.push(current);
    const names = new Set(parts.map((part) => part.trim().split("=", 1)[0].trim().toLowerCase()));
    const bare = new Set(parts.map((part) => part.trim().toLowerCase()));
    return { bare, names };
  };
  async function get(
    check: SmokeCheck,
    path: string,
    expected: number,
    contentType: string,
    dynamic = true,
  ) {
    const response = await fetchSafe(check, path, { headers });
    const status = { expected, actual: response.status };
    if (response.status === 401 || response.status === 403)
      fail(check, "AUTHENTICATED_REQUEST_DENIED", status);
    if (response.status !== expected) fail(check, "UNEXPECTED_HTTP_STATUS", status);
    const mediaType = (response.headers.get("content-type") ?? "")
      .split(";", 1)[0]
      .trim()
      .toLowerCase();
    const validContentType =
      contentType === "javascript"
        ? mediaType === "application/javascript" || mediaType === "text/javascript"
        : mediaType === contentType;
    if (!validContentType) fail(check, "INVALID_CONTENT_TYPE", status);
    if (
      !directives(response.headers.get("x-robots-tag") ?? "").bare.has("noindex") ||
      response.headers.get("x-content-type-options") !== "nosniff"
    )
      fail(check, "MISSING_SECURITY_HEADER", status);
    const cache = directives(response.headers.get("cache-control") ?? "");
    if (
      dynamic
        ? !cache.bare.has("private") || !cache.bare.has("no-store") || cache.names.has("public")
        : !cache.bare.has("immutable")
    )
      fail(check, "INVALID_CACHE_POLICY", status);
    pass(check, status);
    return response;
  }
  const home = await get("authenticated_home", "/", 200, "text/html");
  let html: string;
  try {
    html = await home.text();
  } catch {
    return fail("static_asset_discovery", "NETWORK_ERROR");
  }
  const asset = html.match(/(?:src|href)="(\/_astro\/[a-zA-Z0-9_.-]+)"/)?.[1];
  if (!asset) fail("static_asset_discovery", "STATIC_ASSET_NOT_FOUND");
  pass("static_asset_discovery");
  await assertDenied("unauthenticated_asset", asset);
  await get(
    "authenticated_asset",
    asset,
    200,
    asset.endsWith(".css") ? "text/css" : "javascript",
    false,
  );
  const health = await get("authenticated_health", "/api/health", 200, "application/json");
  let payload: unknown;
  try {
    payload = await health.json();
  } catch {
    return fail("health_payload", "INVALID_HEALTH_RESPONSE");
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("status" in payload) ||
    payload.status !== "ok"
  )
    fail("health_payload", "INVALID_HEALTH_RESPONSE");
  pass("health_payload");
  const readiness = await get("authenticated_readiness", "/api/readiness", 200, "application/json");
  let readinessPayload: unknown;
  try {
    readinessPayload = await readiness.json();
  } catch {
    return fail("readiness_payload", "INVALID_HEALTH_RESPONSE");
  }
  if (
    typeof readinessPayload !== "object" ||
    readinessPayload === null ||
    !("status" in readinessPayload) ||
    readinessPayload.status !== "ready"
  )
    fail("readiness_payload", "INVALID_HEALTH_RESPONSE");
  pass("readiness_payload");
  await get("authenticated_api_404", "/api/not-a-route", 404, "application/json");
  await get("authenticated_html_404", "/nonexistent-page", 404, "text/html");
  const testRoutes = [
    ["authenticated_astro_get", "/session-smoke/astro", "GET"],
    ["authenticated_astro_post", "/session-smoke/astro", "POST"],
    ["authenticated_session_get", "/session-smoke/session", "GET"],
    ["authenticated_session_post", "/session-smoke/session", "POST"],
    ["authenticated_api_session_get", "/api/session-smoke", "GET"],
    ["authenticated_api_session_post", "/api/session-smoke", "POST"],
    ["authenticated_api_db_get", "/api/db-smoke", "GET"],
    ["authenticated_astro_db_get", "/db-smoke", "GET"],
  ] as const;
  for (const [check, path, method] of testRoutes) {
    const response = await fetchSafe(check, path, { headers, method });
    const status = { expected: 404, actual: response.status };
    if (response.status === 401 || response.status === 403)
      fail(check, "AUTHENTICATED_REQUEST_DENIED", status);
    if (response.status >= 300 && response.status < 400)
      fail(check, "UNEXPECTED_HTTP_STATUS", status);
    if (response.status !== 404) fail(check, "TEST_ROUTE_AVAILABLE", status);
    pass(check, status);
  }
}
