import { defineConfig, devices } from "@playwright/test";
import { resolve, sep } from "node:path";

const port = process.env.PLAYWRIGHT_PORT ?? "14321";
if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65527) {
  throw new Error("PLAYWRIGHT_PORT must be a valid TCP port");
}
const persist = process.env.VELLORA_E2E_PERSIST;
const root = resolve(".wrangler/e2e-runs");
if (!persist || !resolve(persist).startsWith(`${root}${sep}`)) {
  throw new Error("Run Playwright through bun run test:e2e with an isolated D1 fixture");
}
const shellQuote = (value: string) => `'${value.replaceAll("'", "'\\''")}'`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: `bun run wrangler dev --local --persist-to ${shellQuote(persist)} --config .test-dist/server/wrangler.json --ip 127.0.0.1 --port ${port}`,
      url: `http://127.0.0.1:${port}/`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `bun run wrangler dev --local --config dist/server/wrangler.json --ip 127.0.0.1 --port ${Number(port) + 1}`,
      url: `http://127.0.0.1:${Number(port) + 1}/`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `bun run wrangler dev --local --config dist/server/wrangler.json --ip 127.0.0.1 --port ${Number(port) + 2} --var APP_MODE:invalid`,
      port: Number(port) + 2,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `bun run wrangler dev --local --persist-to ${shellQuote(`${persist}/guard`)} --config .test-dist/server/wrangler.json --ip 127.0.0.1 --port ${Number(port) + 3} --var APP_ENV:staging`,
      url: `http://127.0.0.1:${Number(port) + 3}/`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    ...(["preview", "staging", "production"] as const).map((environment, index) => ({
      command: `bun run wrangler dev --local --persist-to ${shellQuote(`${persist}/probe-kv`)} --config ${shellQuote(`${persist}/probe-dist/server/wrangler.json`)} --ip 127.0.0.1 --port ${Number(port) + 4 + index} --var APP_ENV:${environment} --var PAYMENTS_MODE:fake`,
      url: `http://127.0.0.1:${Number(port) + 4 + index}/`,
      reuseExistingServer: false,
      timeout: 120_000,
    })),
    {
      command: `bun run wrangler dev --local --persist-to ${shellQuote(`${persist}/probe-empty`)} --config ${shellQuote(`${persist}/probe-dist/server/wrangler.json`)} --ip 127.0.0.1 --port ${Number(port) + 7} --var APP_ENV:preview --var PAYMENTS_MODE:fake`,
      url: `http://127.0.0.1:${Number(port) + 7}/`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `bun run wrangler dev --local --persist-to ${shellQuote(`${persist}/expiry-kv`)} --config ${shellQuote(`${persist}/expiry-dist/server/wrangler.json`)} --ip 127.0.0.1 --port ${Number(port) + 8} --var APP_ENV:preview --var PAYMENTS_MODE:fake`,
      url: `http://127.0.0.1:${Number(port) + 8}/`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
