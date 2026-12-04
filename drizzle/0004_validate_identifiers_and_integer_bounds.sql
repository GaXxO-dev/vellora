-- Canonical lower-case RFC variant UUIDs, versions 1-8, for application-owned IDs.
-- Scoped references are covered by existing foreign keys to those IDs.
-- UTC timestamps are bounded by ECMAScript Date's maximum (8.64e15 ms).
-- EUR minor units are bounded by Number.MAX_SAFE_INTEGER; schema versions,
-- inventory counts, dimensions and image ordering use signed 32-bit maxima.
-- Existing NOT NULL, type and lower-bound CHECKs remain in force.
-- Fail without modifying existing data if legacy rows violate these limits.
CREATE TABLE _migration_0004_guard (ok INTEGER NOT NULL CHECK (ok = 1));
--> statement-breakpoint
INSERT INTO _migration_0004_guard (ok) SELECT 0 WHERE EXISTS (SELECT 1 FROM catalog_templates WHERE payload_schema_version > 2147483647 OR created_at > 8640000000000000);
--> statement-breakpoint
INSERT INTO _migration_0004_guard (ok) SELECT 0 WHERE EXISTS (SELECT 1 FROM workspaces WHERE (length(CAST(id AS BLOB)) != 36 OR id GLOB '*[^0-9a-f-]*' OR substr(id,9,1) != '-' OR substr(id,14,1) != '-' OR substr(id,19,1) != '-' OR substr(id,24,1) != '-' OR length(replace(id,'-','')) != 32 OR substr(id,15,1) NOT GLOB '[1-8]' OR substr(id,20,1) NOT GLOB '[89ab]') OR expires_at > 8640000000000000 OR last_active_at > 8640000000000000 OR created_at > 8640000000000000 OR updated_at > 8640000000000000);
--> statement-breakpoint
INSERT INTO _migration_0004_guard (ok) SELECT 0 WHERE EXISTS (SELECT 1 FROM products WHERE (length(CAST(id AS BLOB)) != 36 OR id GLOB '*[^0-9a-f-]*' OR substr(id,9,1) != '-' OR substr(id,14,1) != '-' OR substr(id,19,1) != '-' OR substr(id,24,1) != '-' OR length(replace(id,'-','')) != 32 OR substr(id,15,1) NOT GLOB '[1-8]' OR substr(id,20,1) NOT GLOB '[89ab]') OR created_at > 8640000000000000 OR updated_at > 8640000000000000);
--> statement-breakpoint
INSERT INTO _migration_0004_guard (ok) SELECT 0 WHERE EXISTS (SELECT 1 FROM product_variants WHERE (length(CAST(id AS BLOB)) != 36 OR id GLOB '*[^0-9a-f-]*' OR substr(id,9,1) != '-' OR substr(id,14,1) != '-' OR substr(id,19,1) != '-' OR substr(id,24,1) != '-' OR length(replace(id,'-','')) != 32 OR substr(id,15,1) NOT GLOB '[1-8]' OR substr(id,20,1) NOT GLOB '[89ab]') OR price_cents > 9007199254740991 OR weight_g > 2147483647 OR width_mm > 2147483647 OR height_mm > 2147483647 OR depth_mm > 2147483647 OR created_at > 8640000000000000 OR updated_at > 8640000000000000);
--> statement-breakpoint
INSERT INTO _migration_0004_guard (ok) SELECT 0 WHERE EXISTS (SELECT 1 FROM categories WHERE (length(CAST(id AS BLOB)) != 36 OR id GLOB '*[^0-9a-f-]*' OR substr(id,9,1) != '-' OR substr(id,14,1) != '-' OR substr(id,19,1) != '-' OR substr(id,24,1) != '-' OR length(replace(id,'-','')) != 32 OR substr(id,15,1) NOT GLOB '[1-8]' OR substr(id,20,1) NOT GLOB '[89ab]') OR created_at > 8640000000000000 OR updated_at > 8640000000000000);
--> statement-breakpoint
INSERT INTO _migration_0004_guard (ok) SELECT 0 WHERE EXISTS (SELECT 1 FROM collections WHERE (length(CAST(id AS BLOB)) != 36 OR id GLOB '*[^0-9a-f-]*' OR substr(id,9,1) != '-' OR substr(id,14,1) != '-' OR substr(id,19,1) != '-' OR substr(id,24,1) != '-' OR length(replace(id,'-','')) != 32 OR substr(id,15,1) NOT GLOB '[1-8]' OR substr(id,20,1) NOT GLOB '[89ab]') OR created_at > 8640000000000000 OR updated_at > 8640000000000000);
--> statement-breakpoint
INSERT INTO _migration_0004_guard (ok) SELECT 0 WHERE EXISTS (SELECT 1 FROM attributes WHERE (length(CAST(id AS BLOB)) != 36 OR id GLOB '*[^0-9a-f-]*' OR substr(id,9,1) != '-' OR substr(id,14,1) != '-' OR substr(id,19,1) != '-' OR substr(id,24,1) != '-' OR length(replace(id,'-','')) != 32 OR substr(id,15,1) NOT GLOB '[1-8]' OR substr(id,20,1) NOT GLOB '[89ab]') OR created_at > 8640000000000000 OR updated_at > 8640000000000000);
--> statement-breakpoint
INSERT INTO _migration_0004_guard (ok) SELECT 0 WHERE EXISTS (SELECT 1 FROM attribute_values WHERE (length(CAST(id AS BLOB)) != 36 OR id GLOB '*[^0-9a-f-]*' OR substr(id,9,1) != '-' OR substr(id,14,1) != '-' OR substr(id,19,1) != '-' OR substr(id,24,1) != '-' OR length(replace(id,'-','')) != 32 OR substr(id,15,1) NOT GLOB '[1-8]' OR substr(id,20,1) NOT GLOB '[89ab]') OR created_at > 8640000000000000 OR updated_at > 8640000000000000);
--> statement-breakpoint
INSERT INTO _migration_0004_guard (ok) SELECT 0 WHERE EXISTS (SELECT 1 FROM product_images WHERE (length(CAST(id AS BLOB)) != 36 OR id GLOB '*[^0-9a-f-]*' OR substr(id,9,1) != '-' OR substr(id,14,1) != '-' OR substr(id,19,1) != '-' OR substr(id,24,1) != '-' OR length(replace(id,'-','')) != 32 OR substr(id,15,1) NOT GLOB '[1-8]' OR substr(id,20,1) NOT GLOB '[89ab]') OR sort_order > 2147483647 OR width > 2147483647 OR height > 2147483647 OR created_at > 8640000000000000 OR updated_at > 8640000000000000);
--> statement-breakpoint
INSERT INTO _migration_0004_guard (ok) SELECT 0 WHERE EXISTS (SELECT 1 FROM inventory WHERE (length(CAST(id AS BLOB)) != 36 OR id GLOB '*[^0-9a-f-]*' OR substr(id,9,1) != '-' OR substr(id,14,1) != '-' OR substr(id,19,1) != '-' OR substr(id,24,1) != '-' OR length(replace(id,'-','')) != 32 OR substr(id,15,1) NOT GLOB '[1-8]' OR substr(id,20,1) NOT GLOB '[89ab]') OR on_hand > 2147483647 OR reserved > 2147483647 OR created_at > 8640000000000000 OR updated_at > 8640000000000000);
--> statement-breakpoint
INSERT INTO _migration_0004_guard (ok) SELECT 0 WHERE EXISTS (SELECT 1 FROM product_categories WHERE created_at > 8640000000000000 OR updated_at > 8640000000000000);
--> statement-breakpoint
INSERT INTO _migration_0004_guard (ok) SELECT 0 WHERE EXISTS (SELECT 1 FROM product_collections WHERE created_at > 8640000000000000 OR updated_at > 8640000000000000);
--> statement-breakpoint
INSERT INTO _migration_0004_guard (ok) SELECT 0 WHERE EXISTS (SELECT 1 FROM variant_attributes WHERE created_at > 8640000000000000 OR updated_at > 8640000000000000);
--> statement-breakpoint
DROP TABLE _migration_0004_guard;
--> statement-breakpoint
CREATE TRIGGER catalog_templates_bounded_insert BEFORE INSERT ON catalog_templates
WHEN NEW.payload_schema_version > 2147483647 OR NEW.created_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER catalog_templates_bounded_update BEFORE UPDATE ON catalog_templates
WHEN NEW.payload_schema_version > 2147483647 OR NEW.created_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER workspaces_bounded_insert BEFORE INSERT ON workspaces
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.expires_at > 8640000000000000 OR NEW.last_active_at > 8640000000000000 OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER workspaces_bounded_update BEFORE UPDATE ON workspaces
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.expires_at > 8640000000000000 OR NEW.last_active_at > 8640000000000000 OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER products_bounded_insert BEFORE INSERT ON products
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER products_bounded_update BEFORE UPDATE ON products
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER product_variants_bounded_insert BEFORE INSERT ON product_variants
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.price_cents > 9007199254740991 OR NEW.weight_g > 2147483647 OR NEW.width_mm > 2147483647 OR NEW.height_mm > 2147483647 OR NEW.depth_mm > 2147483647 OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER product_variants_bounded_update BEFORE UPDATE ON product_variants
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.price_cents > 9007199254740991 OR NEW.weight_g > 2147483647 OR NEW.width_mm > 2147483647 OR NEW.height_mm > 2147483647 OR NEW.depth_mm > 2147483647 OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER categories_bounded_insert BEFORE INSERT ON categories
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER categories_bounded_update BEFORE UPDATE ON categories
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER collections_bounded_insert BEFORE INSERT ON collections
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER collections_bounded_update BEFORE UPDATE ON collections
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER attributes_bounded_insert BEFORE INSERT ON attributes
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER attributes_bounded_update BEFORE UPDATE ON attributes
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER attribute_values_bounded_insert BEFORE INSERT ON attribute_values
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER attribute_values_bounded_update BEFORE UPDATE ON attribute_values
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER product_images_bounded_insert BEFORE INSERT ON product_images
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.sort_order > 2147483647 OR NEW.width > 2147483647 OR NEW.height > 2147483647 OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER product_images_bounded_update BEFORE UPDATE ON product_images
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.sort_order > 2147483647 OR NEW.width > 2147483647 OR NEW.height > 2147483647 OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER inventory_bounded_insert BEFORE INSERT ON inventory
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.on_hand > 2147483647 OR NEW.reserved > 2147483647 OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER inventory_bounded_update BEFORE UPDATE ON inventory
WHEN (length(CAST(NEW.id AS BLOB)) != 36 OR NEW.id GLOB '*[^0-9a-f-]*' OR substr(NEW.id,9,1) != '-' OR substr(NEW.id,14,1) != '-' OR substr(NEW.id,19,1) != '-' OR substr(NEW.id,24,1) != '-' OR length(replace(NEW.id,'-','')) != 32 OR substr(NEW.id,15,1) NOT GLOB '[1-8]' OR substr(NEW.id,20,1) NOT GLOB '[89ab]') OR NEW.on_hand > 2147483647 OR NEW.reserved > 2147483647 OR NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER product_categories_bounded_insert BEFORE INSERT ON product_categories
WHEN NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER product_categories_bounded_update BEFORE UPDATE ON product_categories
WHEN NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER product_collections_bounded_insert BEFORE INSERT ON product_collections
WHEN NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER product_collections_bounded_update BEFORE UPDATE ON product_collections
WHEN NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER variant_attributes_bounded_insert BEFORE INSERT ON variant_attributes
WHEN NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
--> statement-breakpoint
CREATE TRIGGER variant_attributes_bounded_update BEFORE UPDATE ON variant_attributes
WHEN NEW.created_at > 8640000000000000 OR NEW.updated_at > 8640000000000000
BEGIN SELECT RAISE(ABORT, 'invalid identifier or integer upper bound'); END;
