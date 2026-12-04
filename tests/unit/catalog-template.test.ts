import { describe, expect, it } from "vitest";
import { catalogTemplateV1 } from "../../src/modules/catalog/template-v1";
import {
  canonicalJson,
  serializeTemplate,
  templateSchema,
} from "../../src/modules/catalog/template";

describe("catalog template validation", () => {
  it("is deterministic and fits the snapshot limit", async () => {
    const snapshot = await serializeTemplate(catalogTemplateV1);
    expect(snapshot.size).toBeLessThanOrEqual(256 * 1024);
    expect(snapshot.hash).toBe("407784a8f770d602ddb8ca8d4258145860458419b9de33780f19c3dfe4f9f326");
    expect(canonicalJson({ b: 1, a: 2 })).toBe(canonicalJson({ a: 2, b: 1 }));
    expect(catalogTemplateV1.products).toHaveLength(40);
    expect(catalogTemplateV1.products.every((product) => product.variants.length > 0)).toBe(true);
  });

  it("rejects unknown data and invalid references rather than silently dropping it", () => {
    const [first, ...rest] = catalogTemplateV1.products;
    for (const product of [
      { ...first, categoryIds: ["missing"] },
      { ...first, collectionIds: ["calma", "calma"] },
      { ...first, variants: [] },
      { ...first, image: { ...first.image, path: "//example.com/image.jpg" } },
      { ...first, extra: "unreviewed" },
    ]) {
      expect(
        templateSchema.safeParse({ ...catalogTemplateV1, products: [product, ...rest] }).success,
      ).toBe(false);
    }
  });

  it("enforces normalized inventory and dimension maxima", () => {
    const [product, ...rest] = catalogTemplateV1.products;
    const [variant, ...variants] = product.variants;
    for (const field of ["stock", "widthMm", "heightMm", "depthMm", "weightG"] as const) {
      const withValue = (value: number) => ({
        ...catalogTemplateV1,
        products: [
          { ...product, variants: [{ ...variant, [field]: value }, ...variants] },
          ...rest,
        ],
      });
      expect(templateSchema.safeParse(withValue(2147483647)).success).toBe(true);
      expect(templateSchema.safeParse(withValue(2147483648)).success).toBe(false);
    }
  });
});
