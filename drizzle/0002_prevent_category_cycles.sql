-- Custom SQL migration file, put your code below! --
CREATE TRIGGER categories_no_cycle_update
BEFORE UPDATE OF parent_id ON categories
WHEN NEW.parent_id IS NOT NULL AND EXISTS (
  WITH RECURSIVE ancestors(id) AS (
    SELECT NEW.parent_id
    UNION
    SELECT c.parent_id FROM categories c JOIN ancestors a ON c.id = a.id
      WHERE c.workspace_id = NEW.workspace_id AND c.parent_id IS NOT NULL
  )
  SELECT 1 FROM ancestors WHERE id = NEW.id
)
BEGIN
  SELECT RAISE(ABORT, 'category hierarchy cycle');
END;
