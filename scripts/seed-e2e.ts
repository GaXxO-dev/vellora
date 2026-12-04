import { getPlatformProxy } from "wrangler";
import { resolve, sep } from "node:path";
import { catalogTemplateV1 } from "../src/modules/catalog/template-v1";
import { seedCatalogTemplate } from "../src/server/db/seed";

// This isolated fixture can only use the named test environment and local workerd.
const root = resolve(".wrangler/e2e-runs");
const input = process.env.VELLORA_E2E_PERSIST;
if (!input || !resolve(input).startsWith(`${root}${sep}`)) {
  throw new Error("An isolated E2E persistence directory is required");
}
const proxy = await getPlatformProxy<Cloudflare.TestEnv>({
  configPath: "wrangler.jsonc",
  environment: "test",
  remoteBindings: false,
  persist: { path: resolve(input, "v3") },
  envFiles: [],
});
try {
  await seedCatalogTemplate(proxy.env.DB, "catalog-v1", catalogTemplateV1);
} finally {
  await proxy.dispose();
}
