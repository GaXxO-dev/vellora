import { defineConfig } from "vitest/config";

export default defineConfig({
  define: {
    __VELLORA_PREVIEW_KV_PROBE__: "false",
    __VELLORA_PREVIEW_KV_PROBE_EXPIRES__: "0",
    __VELLORA_PREVIEW_KV_PROBE_ID__: '""',
  },
  resolve: { tsconfigPaths: true },
  test: {
    include: ["src/**/*.test.ts", "tests/unit/**/*.test.ts"],
  },
});
