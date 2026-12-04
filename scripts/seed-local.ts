import { getPlatformProxy } from "wrangler";
import { catalogTemplateV1 } from "../src/modules/catalog/template-v1";
import { seedCatalogTemplate } from "../src/server/db/seed";

// Pin the named local environment and disable remote bindings unconditionally.
const proxy = await getPlatformProxy<Cloudflare.LocalEnv>({
  configPath: "wrangler.jsonc",
  environment: "local",
  remoteBindings: false,
  persist: true,
  envFiles: [],
});
try {
  const result = await seedCatalogTemplate(proxy.env.DB, "catalog-v1", catalogTemplateV1);
  console.log(
    `Seeded catalog-v1: ${catalogTemplateV1.products.length} products, ${catalogTemplateV1.products.reduce((count, item) => count + item.variants.length, 0)} variants, ${catalogTemplateV1.categories.length} categories; ${result.size} bytes; SHA-256 ${result.hash}`,
  );
} finally {
  await proxy.dispose();
}
