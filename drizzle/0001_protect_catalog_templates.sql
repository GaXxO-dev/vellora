-- Custom SQL migration file, put your code below! --
CREATE TRIGGER catalog_templates_no_update
BEFORE UPDATE ON catalog_templates
BEGIN
  SELECT RAISE(ABORT, 'catalog template is immutable');
END;
--> statement-breakpoint
CREATE TRIGGER catalog_templates_no_delete
BEFORE DELETE ON catalog_templates
BEGIN
  SELECT RAISE(ABORT, 'catalog template is immutable');
END;
--> statement-breakpoint
CREATE TRIGGER catalog_templates_no_replace
BEFORE INSERT ON catalog_templates
WHEN EXISTS (SELECT 1 FROM catalog_templates WHERE version = NEW.version)
BEGIN
  SELECT RAISE(ABORT, 'catalog template version already exists');
END;
