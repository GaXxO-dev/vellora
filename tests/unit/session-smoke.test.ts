import { describe, expect, it } from "vitest";
import { smokeCookieOptions, validateSmokeToken } from "../../src/server/session-smoke";

const bindings = {
  APP_ENV: "test",
  APP_MODE: "demo",
  PAYMENTS_MODE: "fake",
  EMAIL_MODE: "demo",
};

describe("non-authoritative smoke cookie", () => {
  it("uses host-only HttpOnly SameSite=Lax cookies with Secure outside local HTTP test", () => {
    const local = smokeCookieOptions(new URL("http://localhost/"), bindings);
    expect(local).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/", secure: false });
    expect(local).not.toHaveProperty("domain");
    expect(smokeCookieOptions(new URL("https://example.test/"), bindings).secure).toBe(true);
    expect(
      smokeCookieOptions(new URL("http://example.test/"), {
        ...bindings,
        APP_ENV: "production",
        PAYMENTS_MODE: "sandbox",
      }).secure,
    ).toBe(true);
  });

  it("only validates fixture format and expiry, not authorization", () => {
    const future = Math.floor(Date.now() / 1000) + 60;
    expect(validateSmokeToken(`${future}.${"a".repeat(32)}`)).toBe("valid");
    expect(validateSmokeToken("invalid")).toBe("malformed");
    expect(validateSmokeToken(`1000000000.${"a".repeat(32)}`)).toBe("expired");
    expect(validateSmokeToken(undefined)).toBe("missing");
  });
});
