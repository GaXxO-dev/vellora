import { parseEnvironment } from "./environment";

// These values are test fixtures, not identity or authorization credentials.
export const smokeCookie = "vellora-smoke";
export const smokeExtraCookie = "vellora-smoke-extra";
export const smokeLifetime = 300;

export function smokeEnabled(env: unknown): boolean {
  if (import.meta.env.VELLORA_SMOKE_ENABLED !== true) return false;
  try {
    return parseEnvironment(env).APP_ENV === "test";
  } catch {
    return false;
  }
}

export function smokeCookieOptions(url: URL, env: unknown) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: parseEnvironment(env).APP_ENV !== "test" || url.protocol === "https:",
    maxAge: smokeLifetime,
  };
}

export function issueSmokeToken(): string {
  const expires = Math.floor(Date.now() / 1000) + smokeLifetime;
  const random = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
  return `${expires}.${random}`;
}

export function validateSmokeToken(
  value: string | undefined,
): "valid" | "missing" | "malformed" | "expired" {
  if (value === undefined) return "missing";
  const match = /^([0-9]{10})\.([0-9a-f]{32})$/.exec(value);
  if (!match) return "malformed";
  return Number(match[1]) <= Math.floor(Date.now() / 1000) ? "expired" : "valid";
}
