---
name: ecommerce-domain
description: Implement carts, catalog, orders and demo business rules
---

# ecommerce-domain

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Use PRD acceptance IDs, scoped repositories, integer money, immutable snapshots, separate state machines, URL facets and stable pagination. Do not trust client totals/ownership. Preserve guest cart and merge idempotently; keep simulated shipping and tax explicit.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

docs/01-product-requirements.md
