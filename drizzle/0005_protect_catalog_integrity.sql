-- Reject incompatible historical data; never rewrite user-owned rows.
CREATE TABLE _migration_0005_guard (ok INTEGER NOT NULL CHECK (ok = 1));
--> statement-breakpoint
INSERT INTO _migration_0005_guard SELECT 0 WHERE EXISTS (
  SELECT 1 FROM products WHERE typeof(slug) != 'text' OR instr(slug, char(0)) > 0 OR length(slug) NOT BETWEEN 1 AND 120 OR slug GLOB '*[^a-z0-9-]*' OR slug LIKE '-%' OR slug LIKE '%-' OR slug LIKE '%--%'
  UNION ALL SELECT 1 FROM categories WHERE typeof(slug) != 'text' OR instr(slug, char(0)) > 0 OR length(slug) NOT BETWEEN 1 AND 120 OR slug GLOB '*[^a-z0-9-]*' OR slug LIKE '-%' OR slug LIKE '%-' OR slug LIKE '%--%'
  UNION ALL SELECT 1 FROM collections WHERE typeof(slug) != 'text' OR instr(slug, char(0)) > 0 OR length(slug) NOT BETWEEN 1 AND 120 OR slug GLOB '*[^a-z0-9-]*' OR slug LIKE '-%' OR slug LIKE '%-' OR slug LIKE '%--%'
  UNION ALL SELECT 1 FROM product_variants WHERE typeof(sku) != 'text' OR instr(sku, char(0)) > 0 OR length(sku) NOT BETWEEN 1 AND 80 OR sku GLOB '*[^A-Z0-9-]*' OR sku LIKE '-%' OR sku LIKE '%-' OR sku LIKE '%--%'
);
--> statement-breakpoint
INSERT INTO _migration_0005_guard
WITH RECURSIVE ancestors(workspace_id, origin, id) AS (
  SELECT workspace_id, id, parent_id FROM categories WHERE parent_id IS NOT NULL
  UNION
  SELECT a.workspace_id, a.origin, c.parent_id
  FROM ancestors a JOIN categories c ON c.workspace_id = a.workspace_id AND c.id = a.id
  WHERE c.parent_id IS NOT NULL
)
SELECT 0 WHERE EXISTS (SELECT 1 FROM ancestors WHERE origin = id);
--> statement-breakpoint
DROP TABLE _migration_0005_guard;
--> statement-breakpoint
CREATE TRIGGER categories_no_cycle_insert BEFORE INSERT ON categories
WHEN NEW.parent_id IS NOT NULL AND EXISTS (
  WITH RECURSIVE ancestors(id) AS (
    SELECT NEW.parent_id
    UNION
    SELECT c.parent_id FROM categories c JOIN ancestors a ON c.id = a.id
      WHERE c.workspace_id = NEW.workspace_id AND c.parent_id IS NOT NULL
  )
  SELECT 1 FROM ancestors WHERE id = NEW.id
)
BEGIN SELECT RAISE(ABORT, 'category hierarchy cycle'); END;
--> statement-breakpoint
CREATE TRIGGER products_slug_no_nul_insert BEFORE INSERT ON products
WHEN typeof(NEW.slug) != 'text' OR instr(NEW.slug, char(0)) > 0
BEGIN SELECT RAISE(ABORT, 'invalid product slug'); END;
--> statement-breakpoint
CREATE TRIGGER products_slug_no_nul_update BEFORE UPDATE OF slug ON products
WHEN typeof(NEW.slug) != 'text' OR instr(NEW.slug, char(0)) > 0
BEGIN SELECT RAISE(ABORT, 'invalid product slug'); END;
--> statement-breakpoint
CREATE TRIGGER categories_slug_no_nul_insert BEFORE INSERT ON categories
WHEN typeof(NEW.slug) != 'text' OR instr(NEW.slug, char(0)) > 0
BEGIN SELECT RAISE(ABORT, 'invalid category slug'); END;
--> statement-breakpoint
CREATE TRIGGER categories_slug_no_nul_update BEFORE UPDATE OF slug ON categories
WHEN typeof(NEW.slug) != 'text' OR instr(NEW.slug, char(0)) > 0
BEGIN SELECT RAISE(ABORT, 'invalid category slug'); END;
--> statement-breakpoint
CREATE TRIGGER collections_slug_no_nul_insert BEFORE INSERT ON collections
WHEN typeof(NEW.slug) != 'text' OR instr(NEW.slug, char(0)) > 0
BEGIN SELECT RAISE(ABORT, 'invalid collection slug'); END;
--> statement-breakpoint
CREATE TRIGGER collections_slug_no_nul_update BEFORE UPDATE OF slug ON collections
WHEN typeof(NEW.slug) != 'text' OR instr(NEW.slug, char(0)) > 0
BEGIN SELECT RAISE(ABORT, 'invalid collection slug'); END;
--> statement-breakpoint
CREATE TRIGGER variants_sku_no_nul_insert BEFORE INSERT ON product_variants
WHEN typeof(NEW.sku) != 'text' OR instr(NEW.sku, char(0)) > 0
BEGIN SELECT RAISE(ABORT, 'invalid variant SKU'); END;
--> statement-breakpoint
CREATE TRIGGER variants_sku_no_nul_update BEFORE UPDATE OF sku ON product_variants
WHEN typeof(NEW.sku) != 'text' OR instr(NEW.sku, char(0)) > 0
BEGIN SELECT RAISE(ABORT, 'invalid variant SKU'); END;
