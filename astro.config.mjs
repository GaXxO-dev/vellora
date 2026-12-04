// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import tailwindcss from "@tailwindcss/vite";

const previewKvProbeEnabled = process.env.VELLORA_PREVIEW_KV_PROBE === "1";
const previewKvProbeExpires = Number(process.env.VELLORA_PREVIEW_KV_PROBE_EXPIRES ?? 0);
const previewKvProbeId = process.env.VELLORA_PREVIEW_KV_PROBE_ID ?? "";
const now = Date.now();
if (
  previewKvProbeEnabled &&
  (!Number.isSafeInteger(previewKvProbeExpires) ||
    previewKvProbeExpires <= now ||
    previewKvProbeExpires > now + 60 * 60 * 1000)
) {
  throw new Error("Preview KV probe expiry must be within the next hour");
}
if (
  previewKvProbeEnabled &&
  !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(previewKvProbeId)
) {
  throw new Error("Preview KV probe ID must be a fresh UUIDv4");
}

// https://astro.build/config
export default defineConfig({
  output: "server",
  outDir: process.env.CLOUDFLARE_ENV === "test" ? "./.test-dist" : "./dist",
  adapter: cloudflare({ imageService: "compile", remoteBindings: false }),
  vite: {
    plugins: [tailwindcss()],
    define: {
      "import.meta.env.VELLORA_SMOKE_ENABLED": JSON.stringify(
        process.env.CLOUDFLARE_ENV === "test",
      ),
      __VELLORA_PREVIEW_KV_PROBE__: JSON.stringify(previewKvProbeEnabled),
      __VELLORA_PREVIEW_KV_PROBE_EXPIRES__: JSON.stringify(previewKvProbeExpires),
      __VELLORA_PREVIEW_KV_PROBE_ID__: JSON.stringify(previewKvProbeId),
    },
  },
});
