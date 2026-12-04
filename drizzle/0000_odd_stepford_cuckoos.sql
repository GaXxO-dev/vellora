CREATE TABLE `attribute_values` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`attribute_id` text NOT NULL,
	`value` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`workspace_id`,`attribute_id`) REFERENCES `attributes`(`workspace_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "created_at_integer" CHECK(typeof("attribute_values"."created_at") = 'integer' and "attribute_values"."created_at" >= 0),
	CONSTRAINT "updated_at_integer" CHECK(typeof("attribute_values"."updated_at") = 'integer' and "attribute_values"."updated_at" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `attribute_values_workspace_attribute_id_uq` ON `attribute_values` (`workspace_id`,`attribute_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `attribute_values_workspace_attribute_value_uq` ON `attribute_values` (`workspace_id`,`attribute_id`,`value`);--> statement-breakpoint
CREATE TABLE `attributes` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "created_at_integer" CHECK(typeof("attributes"."created_at") = 'integer' and "attributes"."created_at" >= 0),
	CONSTRAINT "updated_at_integer" CHECK(typeof("attributes"."updated_at") = 'integer' and "attributes"."updated_at" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `attributes_workspace_id_id_uq` ON `attributes` (`workspace_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `attributes_workspace_code_uq` ON `attributes` (`workspace_id`,`code`);--> statement-breakpoint
CREATE TABLE `catalog_templates` (
	`version` text PRIMARY KEY NOT NULL,
	`payload_schema_version` integer NOT NULL,
	`content` text NOT NULL,
	`content_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "catalog_templates_payload_schema_version_integer" CHECK(typeof("catalog_templates"."payload_schema_version") = 'integer' and "catalog_templates"."payload_schema_version" >= 1),
	CONSTRAINT "catalog_templates_created_at_integer" CHECK(typeof("catalog_templates"."created_at") = 'integer' and "catalog_templates"."created_at" >= 0)
);
--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`parent_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`workspace_id`,`parent_id`) REFERENCES `categories`(`workspace_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "categories_not_own_parent" CHECK("categories"."parent_id" is null or "categories"."parent_id" != "categories"."id"),
	CONSTRAINT "created_at_integer" CHECK(typeof("categories"."created_at") = 'integer' and "categories"."created_at" >= 0),
	CONSTRAINT "updated_at_integer" CHECK(typeof("categories"."updated_at") = 'integer' and "categories"."updated_at" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categories_workspace_id_id_uq` ON `categories` (`workspace_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `categories_workspace_slug_uq` ON `categories` (`workspace_id`,`slug`);--> statement-breakpoint
CREATE INDEX `categories_workspace_parent_idx` ON `categories` (`workspace_id`,`parent_id`);--> statement-breakpoint
CREATE TABLE `collections` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "created_at_integer" CHECK(typeof("collections"."created_at") = 'integer' and "collections"."created_at" >= 0),
	CONSTRAINT "updated_at_integer" CHECK(typeof("collections"."updated_at") = 'integer' and "collections"."updated_at" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `collections_workspace_id_id_uq` ON `collections` (`workspace_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `collections_workspace_slug_uq` ON `collections` (`workspace_id`,`slug`);--> statement-breakpoint
CREATE TABLE `inventory` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`variant_id` text NOT NULL,
	`on_hand` integer DEFAULT 0 NOT NULL,
	`reserved` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`workspace_id`,`variant_id`) REFERENCES `product_variants`(`workspace_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "inventory_on_hand" CHECK(typeof("inventory"."on_hand") = 'integer' and "inventory"."on_hand" >= 0),
	CONSTRAINT "inventory_reserved" CHECK(typeof("inventory"."reserved") = 'integer' and "inventory"."reserved" >= 0),
	CONSTRAINT "inventory_reserved_lte_on_hand" CHECK("inventory"."reserved" <= "inventory"."on_hand"),
	CONSTRAINT "created_at_integer" CHECK(typeof("inventory"."created_at") = 'integer' and "inventory"."created_at" >= 0),
	CONSTRAINT "updated_at_integer" CHECK(typeof("inventory"."updated_at") = 'integer' and "inventory"."updated_at" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `inventory_workspace_variant_uq` ON `inventory` (`workspace_id`,`variant_id`);--> statement-breakpoint
CREATE TABLE `product_categories` (
	`workspace_id` text NOT NULL,
	`product_id` text NOT NULL,
	`category_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`workspace_id`, `product_id`, `category_id`),
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`workspace_id`,`product_id`) REFERENCES `products`(`workspace_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`workspace_id`,`category_id`) REFERENCES `categories`(`workspace_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "created_at_integer" CHECK(typeof("product_categories"."created_at") = 'integer' and "product_categories"."created_at" >= 0),
	CONSTRAINT "updated_at_integer" CHECK(typeof("product_categories"."updated_at") = 'integer' and "product_categories"."updated_at" >= 0)
);
--> statement-breakpoint
CREATE INDEX `product_categories_reverse_idx` ON `product_categories` (`workspace_id`,`category_id`,`product_id`);--> statement-breakpoint
CREATE TABLE `product_collections` (
	`workspace_id` text NOT NULL,
	`product_id` text NOT NULL,
	`collection_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`workspace_id`, `product_id`, `collection_id`),
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`workspace_id`,`product_id`) REFERENCES `products`(`workspace_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`workspace_id`,`collection_id`) REFERENCES `collections`(`workspace_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "created_at_integer" CHECK(typeof("product_collections"."created_at") = 'integer' and "product_collections"."created_at" >= 0),
	CONSTRAINT "updated_at_integer" CHECK(typeof("product_collections"."updated_at") = 'integer' and "product_collections"."updated_at" >= 0)
);
--> statement-breakpoint
CREATE INDEX `product_collections_reverse_idx` ON `product_collections` (`workspace_id`,`collection_id`,`product_id`);--> statement-breakpoint
CREATE TABLE `product_images` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`product_id` text NOT NULL,
	`variant_id` text,
	`object_key` text NOT NULL,
	`alt` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`width` integer,
	`height` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`workspace_id`,`product_id`) REFERENCES `products`(`workspace_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`workspace_id`,`product_id`,`variant_id`) REFERENCES `product_variants`(`workspace_id`,`product_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "product_images_sort_order" CHECK(typeof("product_images"."sort_order") = 'integer' and "product_images"."sort_order" >= 0),
	CONSTRAINT "product_images_width" CHECK("product_images"."width" is null or (typeof("product_images"."width") = 'integer' and "product_images"."width" >= 1)),
	CONSTRAINT "product_images_height" CHECK("product_images"."height" is null or (typeof("product_images"."height") = 'integer' and "product_images"."height" >= 1)),
	CONSTRAINT "created_at_integer" CHECK(typeof("product_images"."created_at") = 'integer' and "product_images"."created_at" >= 0),
	CONSTRAINT "updated_at_integer" CHECK(typeof("product_images"."updated_at") = 'integer' and "product_images"."updated_at" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_images_workspace_object_key_uq` ON `product_images` (`workspace_id`,`object_key`);--> statement-breakpoint
CREATE INDEX `product_images_workspace_product_sort_idx` ON `product_images` (`workspace_id`,`product_id`,`sort_order`,`id`);--> statement-breakpoint
CREATE INDEX `product_images_workspace_product_variant_idx` ON `product_images` (`workspace_id`,`product_id`,`variant_id`);--> statement-breakpoint
CREATE TABLE `product_variants` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`product_id` text NOT NULL,
	`sku` text NOT NULL,
	`title` text NOT NULL,
	`price_cents` integer NOT NULL,
	`currency` text DEFAULT 'EUR' NOT NULL,
	`weight_g` integer,
	`width_mm` integer,
	`height_mm` integer,
	`depth_mm` integer,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`workspace_id`,`product_id`) REFERENCES `products`(`workspace_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "variants_price_cents" CHECK(typeof("product_variants"."price_cents") = 'integer' and "product_variants"."price_cents" >= 0),
	CONSTRAINT "variants_currency" CHECK("product_variants"."currency" = 'EUR'),
	CONSTRAINT "variants_weight_g" CHECK("product_variants"."weight_g" is null or (typeof("product_variants"."weight_g") = 'integer' and "product_variants"."weight_g" >= 1)),
	CONSTRAINT "variants_width_mm" CHECK("product_variants"."width_mm" is null or (typeof("product_variants"."width_mm") = 'integer' and "product_variants"."width_mm" >= 1)),
	CONSTRAINT "variants_height_mm" CHECK("product_variants"."height_mm" is null or (typeof("product_variants"."height_mm") = 'integer' and "product_variants"."height_mm" >= 1)),
	CONSTRAINT "variants_depth_mm" CHECK("product_variants"."depth_mm" is null or (typeof("product_variants"."depth_mm") = 'integer' and "product_variants"."depth_mm" >= 1)),
	CONSTRAINT "variants_active" CHECK(typeof("product_variants"."active") = 'integer' and "product_variants"."active" in (0, 1)),
	CONSTRAINT "created_at_integer" CHECK(typeof("product_variants"."created_at") = 'integer' and "product_variants"."created_at" >= 0),
	CONSTRAINT "updated_at_integer" CHECK(typeof("product_variants"."updated_at") = 'integer' and "product_variants"."updated_at" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `variants_workspace_id_id_uq` ON `product_variants` (`workspace_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `variants_workspace_product_id_id_uq` ON `product_variants` (`workspace_id`,`product_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `variants_workspace_sku_uq` ON `product_variants` (`workspace_id`,`sku`);--> statement-breakpoint
CREATE INDEX `variants_workspace_product_active_idx` ON `product_variants` (`workspace_id`,`product_id`,`active`);--> statement-breakpoint
CREATE INDEX `variants_workspace_price_idx` ON `product_variants` (`workspace_id`,`price_cents`,`id`);--> statement-breakpoint
CREATE TABLE `products` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`room` text,
	`style` text,
	`dimensions_summary` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "products_status" CHECK("products"."status" in ('draft', 'published', 'archived')),
	CONSTRAINT "created_at_integer" CHECK(typeof("products"."created_at") = 'integer' and "products"."created_at" >= 0),
	CONSTRAINT "updated_at_integer" CHECK(typeof("products"."updated_at") = 'integer' and "products"."updated_at" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `products_workspace_id_id_uq` ON `products` (`workspace_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `products_workspace_slug_uq` ON `products` (`workspace_id`,`slug`);--> statement-breakpoint
CREATE INDEX `products_workspace_status_slug_idx` ON `products` (`workspace_id`,`status`,`slug`);--> statement-breakpoint
CREATE TABLE `variant_attributes` (
	`workspace_id` text NOT NULL,
	`variant_id` text NOT NULL,
	`attribute_id` text NOT NULL,
	`value_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`workspace_id`, `variant_id`, `attribute_id`),
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`workspace_id`,`variant_id`) REFERENCES `product_variants`(`workspace_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`workspace_id`,`attribute_id`,`value_id`) REFERENCES `attribute_values`(`workspace_id`,`attribute_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "created_at_integer" CHECK(typeof("variant_attributes"."created_at") = 'integer' and "variant_attributes"."created_at" >= 0),
	CONSTRAINT "updated_at_integer" CHECK(typeof("variant_attributes"."updated_at") = 'integer' and "variant_attributes"."updated_at" >= 0)
);
--> statement-breakpoint
CREATE INDEX `variant_attributes_value_idx` ON `variant_attributes` (`workspace_id`,`attribute_id`,`value_id`,`variant_id`);--> statement-breakpoint
CREATE TABLE `workspaces` (
	`id` text PRIMARY KEY NOT NULL,
	`seed_version` text,
	`status` text DEFAULT 'provisioning' NOT NULL,
	`expires_at` integer NOT NULL,
	`last_active_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`seed_version`) REFERENCES `catalog_templates`(`version`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "workspaces_status" CHECK("workspaces"."status" in ('active', 'provisioning', 'expired', 'deleting')),
	CONSTRAINT "workspaces_expires_at_integer" CHECK(typeof("workspaces"."expires_at") = 'integer' and "workspaces"."expires_at" >= 0),
	CONSTRAINT "workspaces_last_active_at_integer" CHECK(typeof("workspaces"."last_active_at") = 'integer' and "workspaces"."last_active_at" >= 0),
	CONSTRAINT "created_at_integer" CHECK(typeof("workspaces"."created_at") = 'integer' and "workspaces"."created_at" >= 0),
	CONSTRAINT "updated_at_integer" CHECK(typeof("workspaces"."updated_at") = 'integer' and "workspaces"."updated_at" >= 0)
);
--> statement-breakpoint
CREATE INDEX `workspaces_status_expires_idx` ON `workspaces` (`status`,`expires_at`);