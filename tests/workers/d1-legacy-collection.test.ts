import { it } from "vitest";
import { verifyLegacyKey } from "./legacy-key-fixture";

it("rejects and preserves a legacy malformed collection slug", async () => {
  await verifyLegacyKey("collections");
});
