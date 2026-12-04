// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import tailwindcss from "@tailwindcss/vite";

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
    },
  },
});
