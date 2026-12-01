---
name: drizzle-d1
description: Design D1 schemas, migrations and scoped SQL
---

# drizzle-d1

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Read database design. Use integer money, FK/check/unique/indexes and scope predicates. Drizzle Kit generates SQL; Wrangler applies locally. Test empty DB seed, migrations and rollback. Use batch for atomic writes; conditional UPDATE zero rows does not abort. Inspect query plan.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

https://developers.cloudflare.com/d1/worker-api/d1-database/
