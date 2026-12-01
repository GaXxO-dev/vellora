---
description: Prepare deployment plan only
---

Read AGENTS.md first.

Target: $ARGUMENTS
Inspect configuration, gates, migrations, secrets requirements and rollback. Produce exact manual commands, estimated resource scope and smoke test checklist. Do not execute remote operations.

Report changed files, actual verification, blockers and next step. No automatic commit/push/deploy.

Load deployment-environments and follow docs/deployment-strategy.md. Distinguish PR Preview, staging and public production; check exact SHA, generated config, isolated resource IDs, migration and rollback gates, Access and secrets. Never use Version URLs for isolated previews. All payments sandbox/fake.
