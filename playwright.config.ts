import { defineConfig, devices } from "@playwright/test";

const port = process.env.PLAYWRIGHT_PORT ?? "14321";
if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65533) {
  throw new Error("PLAYWRIGHT_PORT must be a valid TCP port");
}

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
      command: `bun run wrangler dev --local --config .test-dist/server/wrangler.json --ip 127.0.0.1 --port ${port}`,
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
  ],
});
