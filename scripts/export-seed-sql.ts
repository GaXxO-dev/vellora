import { catalogTemplateV1 } from "../src/modules/catalog/template-v1";
import { serializeTemplate } from "../src/modules/catalog/template";

// Output only; the operator must review the target and authorize any remote execution.
const snapshot = await serializeTemplate(catalogTemplateV1);
const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;
console.log(
  `INSERT INTO catalog_templates (version, payload_schema_version, content, content_hash, created_at) SELECT 'catalog-v1', 1, ${quote(snapshot.content)}, ${quote(snapshot.hash)}, 0 WHERE NOT EXISTS (SELECT 1 FROM catalog_templates WHERE version = 'catalog-v1');`,
);
