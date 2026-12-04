import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
  type AnySQLiteColumn,
} from "drizzle-orm/sqlite-core";

// IDs are application-issued UUID text. All timestamps are UTC epoch milliseconds.
const id = () => text("id").primaryKey().notNull();
const workspaceId = () =>
  text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "restrict" });
const timestamps = () => ({
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});
const integerAtLeast = (column: AnySQLiteColumn, minimum: number) =>
  sql`typeof(${column}) = 'integer' and ${column} >= ${sql.raw(String(minimum))}`;
const optionalIntegerAtLeast = (column: AnySQLiteColumn, minimum: number) =>
  sql`${column} is null or (${integerAtLeast(column, minimum)})`;
const timestampChecks = (table: { createdAt: AnySQLiteColumn; updatedAt: AnySQLiteColumn }) => [
  check("created_at_integer", integerAtLeast(table.createdAt, 0)),
  check("updated_at_integer", integerAtLeast(table.updatedAt, 0)),
];

export const catalogTemplates = sqliteTable(
  "catalog_templates",
  {
    version: text("version").primaryKey().notNull(),
    payloadSchemaVersion: integer("payload_schema_version").notNull(),
    content: text("content").notNull(),
    contentHash: text("content_hash").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    check(
      "catalog_templates_payload_schema_version_integer",
      integerAtLeast(t.payloadSchemaVersion, 1),
    ),
    check("catalog_templates_created_at_integer", integerAtLeast(t.createdAt, 0)),
  ],
);

export const workspaces = sqliteTable(
  "workspaces",
  {
    id: id(),
    seedVersion: text("seed_version").references(() => catalogTemplates.version, {
      onDelete: "restrict",
    }),
    status: text("status", { enum: ["active", "provisioning", "expired", "deleting"] })
      .notNull()
      .default("provisioning"),
    expiresAt: integer("expires_at").notNull(),
    lastActiveAt: integer("last_active_at").notNull(),
    ...timestamps(),
  },
  (t) => [
    check(
      "workspaces_status",
      sql`${t.status} in ('active', 'provisioning', 'expired', 'deleting')`,
    ),
    check("workspaces_expires_at_integer", integerAtLeast(t.expiresAt, 0)),
    check("workspaces_last_active_at_integer", integerAtLeast(t.lastActiveAt, 0)),
    ...timestampChecks(t),
    index("workspaces_status_expires_idx").on(t.status, t.expiresAt),
  ],
);

export const products = sqliteTable(
  "products",
  {
    id: id(),
    workspaceId: workspaceId(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    status: text("status", { enum: ["draft", "published", "archived"] })
      .notNull()
      .default("draft"),
    room: text("room"),
    style: text("style"),
    dimensionsSummary: text("dimensions_summary"),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("products_workspace_id_id_uq").on(t.workspaceId, t.id),
    uniqueIndex("products_workspace_slug_uq").on(t.workspaceId, t.slug),
    index("products_workspace_status_slug_idx").on(t.workspaceId, t.status, t.slug),
    check("products_status", sql`${t.status} in ('draft', 'published', 'archived')`),
    ...timestampChecks(t),
  ],
);

export const productVariants = sqliteTable(
  "product_variants",
  {
    id: id(),
    workspaceId: workspaceId(),
    productId: text("product_id").notNull(),
    sku: text("sku").notNull(),
    title: text("title").notNull(),
    priceCents: integer("price_cents").notNull(),
    currency: text("currency").notNull().default("EUR"),
    weightG: integer("weight_g"),
    widthMm: integer("width_mm"),
    heightMm: integer("height_mm"),
    depthMm: integer("depth_mm"),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    ...timestamps(),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.productId],
      foreignColumns: [products.workspaceId, products.id],
    }).onDelete("restrict"),
    uniqueIndex("variants_workspace_id_id_uq").on(t.workspaceId, t.id),
    uniqueIndex("variants_workspace_product_id_id_uq").on(t.workspaceId, t.productId, t.id),
    uniqueIndex("variants_workspace_sku_uq").on(t.workspaceId, t.sku),
    index("variants_workspace_product_active_idx").on(t.workspaceId, t.productId, t.active),
    index("variants_workspace_price_idx").on(t.workspaceId, t.priceCents, t.id),
    check("variants_price_cents", integerAtLeast(t.priceCents, 0)),
    check("variants_currency", sql`${t.currency} = 'EUR'`),
    check("variants_weight_g", optionalIntegerAtLeast(t.weightG, 1)),
    check("variants_width_mm", optionalIntegerAtLeast(t.widthMm, 1)),
    check("variants_height_mm", optionalIntegerAtLeast(t.heightMm, 1)),
    check("variants_depth_mm", optionalIntegerAtLeast(t.depthMm, 1)),
    check("variants_active", sql`typeof(${t.active}) = 'integer' and ${t.active} in (0, 1)`),
    ...timestampChecks(t),
  ],
);

export const categories = sqliteTable(
  "categories",
  {
    id: id(),
    workspaceId: workspaceId(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    parentId: text("parent_id"),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("categories_workspace_id_id_uq").on(t.workspaceId, t.id),
    uniqueIndex("categories_workspace_slug_uq").on(t.workspaceId, t.slug),
    foreignKey({
      columns: [t.workspaceId, t.parentId],
      foreignColumns: [t.workspaceId, t.id],
    }).onDelete("restrict"),
    index("categories_workspace_parent_idx").on(t.workspaceId, t.parentId),
    check("categories_not_own_parent", sql`${t.parentId} is null or ${t.parentId} != ${t.id}`),
    ...timestampChecks(t),
  ],
);

export const collections = sqliteTable(
  "collections",
  {
    id: id(),
    workspaceId: workspaceId(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("collections_workspace_id_id_uq").on(t.workspaceId, t.id),
    uniqueIndex("collections_workspace_slug_uq").on(t.workspaceId, t.slug),
    ...timestampChecks(t),
  ],
);

export const productCategories = sqliteTable(
  "product_categories",
  {
    workspaceId: workspaceId(),
    productId: text("product_id").notNull(),
    categoryId: text("category_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.productId, t.categoryId] }),
    foreignKey({
      columns: [t.workspaceId, t.productId],
      foreignColumns: [products.workspaceId, products.id],
    }).onDelete("restrict"),
    foreignKey({
      columns: [t.workspaceId, t.categoryId],
      foreignColumns: [categories.workspaceId, categories.id],
    }).onDelete("restrict"),
    index("product_categories_reverse_idx").on(t.workspaceId, t.categoryId, t.productId),
    ...timestampChecks(t),
  ],
);

export const productCollections = sqliteTable(
  "product_collections",
  {
    workspaceId: workspaceId(),
    productId: text("product_id").notNull(),
    collectionId: text("collection_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.productId, t.collectionId] }),
    foreignKey({
      columns: [t.workspaceId, t.productId],
      foreignColumns: [products.workspaceId, products.id],
    }).onDelete("restrict"),
    foreignKey({
      columns: [t.workspaceId, t.collectionId],
      foreignColumns: [collections.workspaceId, collections.id],
    }).onDelete("restrict"),
    index("product_collections_reverse_idx").on(t.workspaceId, t.collectionId, t.productId),
    ...timestampChecks(t),
  ],
);

export const attributes = sqliteTable(
  "attributes",
  {
    id: id(),
    workspaceId: workspaceId(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("attributes_workspace_id_id_uq").on(t.workspaceId, t.id),
    uniqueIndex("attributes_workspace_code_uq").on(t.workspaceId, t.code),
    ...timestampChecks(t),
  ],
);

export const attributeValues = sqliteTable(
  "attribute_values",
  {
    id: id(),
    workspaceId: workspaceId(),
    attributeId: text("attribute_id").notNull(),
    value: text("value").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.attributeId],
      foreignColumns: [attributes.workspaceId, attributes.id],
    }).onDelete("restrict"),
    uniqueIndex("attribute_values_workspace_attribute_id_uq").on(
      t.workspaceId,
      t.attributeId,
      t.id,
    ),
    uniqueIndex("attribute_values_workspace_attribute_value_uq").on(
      t.workspaceId,
      t.attributeId,
      t.value,
    ),
    ...timestampChecks(t),
  ],
);

export const variantAttributes = sqliteTable(
  "variant_attributes",
  {
    workspaceId: workspaceId(),
    variantId: text("variant_id").notNull(),
    attributeId: text("attribute_id").notNull(),
    valueId: text("value_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.variantId, t.attributeId] }),
    foreignKey({
      columns: [t.workspaceId, t.variantId],
      foreignColumns: [productVariants.workspaceId, productVariants.id],
    }).onDelete("restrict"),
    foreignKey({
      columns: [t.workspaceId, t.attributeId, t.valueId],
      foreignColumns: [
        attributeValues.workspaceId,
        attributeValues.attributeId,
        attributeValues.id,
      ],
    }).onDelete("restrict"),
    index("variant_attributes_value_idx").on(t.workspaceId, t.attributeId, t.valueId, t.variantId),
    ...timestampChecks(t),
  ],
);

export const productImages = sqliteTable(
  "product_images",
  {
    id: id(),
    workspaceId: workspaceId(),
    productId: text("product_id").notNull(),
    variantId: text("variant_id"),
    objectKey: text("object_key").notNull(),
    alt: text("alt").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    width: integer("width"),
    height: integer("height"),
    ...timestamps(),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.productId],
      foreignColumns: [products.workspaceId, products.id],
    }).onDelete("restrict"),
    foreignKey({
      columns: [t.workspaceId, t.productId, t.variantId],
      foreignColumns: [productVariants.workspaceId, productVariants.productId, productVariants.id],
    }).onDelete("restrict"),
    uniqueIndex("product_images_workspace_object_key_uq").on(t.workspaceId, t.objectKey),
    index("product_images_workspace_product_sort_idx").on(
      t.workspaceId,
      t.productId,
      t.sortOrder,
      t.id,
    ),
    index("product_images_workspace_product_variant_idx").on(
      t.workspaceId,
      t.productId,
      t.variantId,
    ),
    check("product_images_sort_order", integerAtLeast(t.sortOrder, 0)),
    check("product_images_width", optionalIntegerAtLeast(t.width, 1)),
    check("product_images_height", optionalIntegerAtLeast(t.height, 1)),
    ...timestampChecks(t),
  ],
);

export const inventory = sqliteTable(
  "inventory",
  {
    id: id(),
    workspaceId: workspaceId(),
    variantId: text("variant_id").notNull(),
    onHand: integer("on_hand").notNull().default(0),
    reserved: integer("reserved").notNull().default(0),
    ...timestamps(),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.variantId],
      foreignColumns: [productVariants.workspaceId, productVariants.id],
    }).onDelete("restrict"),
    uniqueIndex("inventory_workspace_variant_uq").on(t.workspaceId, t.variantId),
    check("inventory_on_hand", integerAtLeast(t.onHand, 0)),
    check("inventory_reserved", integerAtLeast(t.reserved, 0)),
    check("inventory_reserved_lte_on_hand", sql`${t.reserved} <= ${t.onHand}`),
    ...timestampChecks(t),
  ],
);
