import { describe, expect, it } from "vitest";
import { parseEnvironment } from "../../src/server/environment";

describe("runtime environment guard", () => {
  for (const appEnv of ["local", "test", "preview", "staging", "production"] as const) {
    for (const payments of ["fake", "sandbox"] as const) {
      it(`${appEnv} with ${payments} payments`, () => {
        const bindings = {
          APP_ENV: appEnv,
          APP_MODE: "demo",
          PAYMENTS_MODE: payments,
          EMAIL_MODE: "demo",
        };
        if (payments === "sandbox" && ["local", "test", "preview"].includes(appEnv)) {
          expect(() => parseEnvironment(bindings)).toThrow();
        } else {
          expect(parseEnvironment(bindings)).toMatchObject(bindings);
        }
      });
    }
  }

  it.each([
    ["APP_ENV", undefined],
    ["APP_ENV", "prod"],
    ["APP_MODE", "live"],
    ["PAYMENTS_MODE", "live"],
    ["EMAIL_MODE", "allowlisted"],
    ["EMAIL_MODE", ""],
  ])("rejects unsafe or missing %s", (key, value) => {
    const bindings = {
      APP_ENV: "preview",
      APP_MODE: "demo",
      PAYMENTS_MODE: "fake",
      EMAIL_MODE: "demo",
      [key]: value,
    };
    expect(() => parseEnvironment(bindings)).toThrow();
  });

  it.each([undefined, null, {}, "production", []])("rejects invalid bindings %s", (value) => {
    expect(() => parseEnvironment(value)).toThrow();
  });
});
