-- Custom SQL migration file, put your code below! --
CREATE TRIGGER products_slug_insert BEFORE INSERT ON products
WHEN length(NEW.slug) NOT BETWEEN 1 AND 120 OR NEW.slug GLOB '*[^a-z0-9-]*'
  OR NEW.slug LIKE '-%' OR NEW.slug LIKE '%-' OR NEW.slug LIKE '%--%'
BEGIN SELECT RAISE(ABORT, 'invalid product slug'); END;
--> statement-breakpoint
CREATE TRIGGER products_slug_update BEFORE UPDATE OF slug ON products
WHEN length(NEW.slug) NOT BETWEEN 1 AND 120 OR NEW.slug GLOB '*[^a-z0-9-]*'
  OR NEW.slug LIKE '-%' OR NEW.slug LIKE '%-' OR NEW.slug LIKE '%--%'
BEGIN SELECT RAISE(ABORT, 'invalid product slug'); END;
--> statement-breakpoint
CREATE TRIGGER categories_slug_insert BEFORE INSERT ON categories
WHEN length(NEW.slug) NOT BETWEEN 1 AND 120 OR NEW.slug GLOB '*[^a-z0-9-]*'
  OR NEW.slug LIKE '-%' OR NEW.slug LIKE '%-' OR NEW.slug LIKE '%--%'
BEGIN SELECT RAISE(ABORT, 'invalid category slug'); END;
--> statement-breakpoint
CREATE TRIGGER categories_slug_update BEFORE UPDATE OF slug ON categories
WHEN length(NEW.slug) NOT BETWEEN 1 AND 120 OR NEW.slug GLOB '*[^a-z0-9-]*'
  OR NEW.slug LIKE '-%' OR NEW.slug LIKE '%-' OR NEW.slug LIKE '%--%'
BEGIN SELECT RAISE(ABORT, 'invalid category slug'); END;
--> statement-breakpoint
CREATE TRIGGER collections_slug_insert BEFORE INSERT ON collections
WHEN length(NEW.slug) NOT BETWEEN 1 AND 120 OR NEW.slug GLOB '*[^a-z0-9-]*'
  OR NEW.slug LIKE '-%' OR NEW.slug LIKE '%-' OR NEW.slug LIKE '%--%'
BEGIN SELECT RAISE(ABORT, 'invalid collection slug'); END;
--> statement-breakpoint
CREATE TRIGGER collections_slug_update BEFORE UPDATE OF slug ON collections
WHEN length(NEW.slug) NOT BETWEEN 1 AND 120 OR NEW.slug GLOB '*[^a-z0-9-]*'
  OR NEW.slug LIKE '-%' OR NEW.slug LIKE '%-' OR NEW.slug LIKE '%--%'
BEGIN SELECT RAISE(ABORT, 'invalid collection slug'); END;
--> statement-breakpoint
CREATE TRIGGER variants_sku_insert BEFORE INSERT ON product_variants
WHEN length(NEW.sku) NOT BETWEEN 1 AND 80 OR NEW.sku GLOB '*[^A-Z0-9-]*'
  OR NEW.sku LIKE '-%' OR NEW.sku LIKE '%-' OR NEW.sku LIKE '%--%'
BEGIN SELECT RAISE(ABORT, 'invalid variant SKU'); END;
--> statement-breakpoint
CREATE TRIGGER variants_sku_update BEFORE UPDATE OF sku ON product_variants
WHEN length(NEW.sku) NOT BETWEEN 1 AND 80 OR NEW.sku GLOB '*[^A-Z0-9-]*'
  OR NEW.sku LIKE '-%' OR NEW.sku LIKE '%-' OR NEW.sku LIKE '%--%'
BEGIN SELECT RAISE(ABORT, 'invalid variant SKU'); END;
