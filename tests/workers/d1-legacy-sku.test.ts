import { it } from "vitest";
import { verifyLegacyKey } from "./legacy-key-fixture";

it("rejects and preserves a legacy malformed SKU", async () => {
  await verifyLegacyKey("product_variants");
});
