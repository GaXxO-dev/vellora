import { z } from "zod";

const variant = z.strictObject({
  id: z.string().min(1),
  sku: z
    .string()
    .max(80)
    .regex(/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/),
  finish: z.string().min(1),
  color: z.string().min(1),
  priceCents: z.number().int().nonnegative(),
  stock: z.number().int().nonnegative().max(2147483647),
  widthMm: z.number().int().positive().max(2147483647),
  heightMm: z.number().int().positive().max(2147483647),
  depthMm: z.number().int().positive().max(2147483647),
  weightG: z.number().int().positive().max(2147483647),
});

export const templateSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    categories: z.array(z.strictObject({ id: z.string().min(1), name: z.string().min(1) })),
    collections: z.array(z.strictObject({ id: z.string().min(1), name: z.string().min(1) })),
    products: z
      .array(
        z.strictObject({
          id: z.string().min(1),
          slug: z
            .string()
            .max(120)
            .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
          name: z.string().min(1),
          description: z.string().min(30),
          status: z.enum(["published", "draft", "archived"]),
          material: z.string().min(1),
          style: z.string().min(1),
          room: z.string().min(1),
          categoryIds: z.array(z.string()).min(1),
          collectionIds: z.array(z.string()).min(1),
          image: z.strictObject({
            path: z.string().regex(/^\/(?!\/)[a-zA-Z0-9/_-]+(?:\.[a-zA-Z0-9]+)$/),
            alt: z.string().min(1),
          }),
          variants: z.array(variant).min(1),
        }),
      )
      .min(1),
  })
  .superRefine((value, ctx) => {
    const categories = new Set(value.categories.map((x) => x.id));
    const collections = new Set(value.collections.map((x) => x.id));
    const ids = new Set<string>();
    const slugs = new Set<string>();
    const skus = new Set<string>();
    for (const product of value.products) {
      if (ids.has(product.id) || slugs.has(product.slug)) {
        ctx.addIssue({ code: "custom", message: `Duplicate product: ${product.id}` });
      }
      ids.add(product.id);
      slugs.add(product.slug);
      if (
        product.categoryIds.some((id) => !categories.has(id)) ||
        product.collectionIds.some((id) => !collections.has(id)) ||
        new Set(product.categoryIds).size !== product.categoryIds.length ||
        new Set(product.collectionIds).size !== product.collectionIds.length
      ) {
        ctx.addIssue({ code: "custom", message: `Invalid reference: ${product.id}` });
      }
      for (const item of product.variants) {
        if (ids.has(item.id) || skus.has(item.sku)) {
          ctx.addIssue({ code: "custom", message: `Duplicate variant: ${item.id}` });
        }
        ids.add(item.id);
        skus.add(item.sku);
      }
    }
    if (
      categories.size !== value.categories.length ||
      collections.size !== value.collections.length
    ) {
      ctx.addIssue({ code: "custom", message: "Duplicate category or collection" });
    }
  });

export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return `{${Object.keys(object)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(object[key])}`)
      .join(",")}}`;
  }
  const result = JSON.stringify(value);
  if (result === undefined) throw new Error("Non-JSON template value");
  return result;
}

export async function serializeTemplate(value: unknown) {
  const content = canonicalJson(templateSchema.parse(value));
  const bytes = new TextEncoder().encode(content);
  if (bytes.length > 256 * 1024) throw new Error("Catalog template exceeds 256 KiB");
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return {
    content,
    size: bytes.length,
    hash: Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join(""),
  };
}
