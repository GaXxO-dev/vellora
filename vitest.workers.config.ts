import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  define: {
    __VELLORA_PREVIEW_KV_PROBE__: "false",
    __VELLORA_PREVIEW_KV_PROBE_EXPIRES__: "0",
    __VELLORA_PREVIEW_KV_PROBE_ID__: '""',
  },
  resolve: { tsconfigPaths: true },
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc", environment: "test" },
      miniflare: { bindings: { TEST_MIGRATIONS: await readD1Migrations("drizzle") } },
    }),
  ],
  test: {
    include: ["tests/workers/**/*.test.ts"],
  },
});
