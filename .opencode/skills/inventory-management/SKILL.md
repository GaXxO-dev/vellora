---
name: inventory-management
description: Implement atomic SKU reservations and stock movements
---

# inventory-management

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Read database design invariants. Reserve only checkout, conditional update plus abort guard in transaction/batch, rollback entire multi-line reservation. Consume/release once; explicit restock; never negative. Test simultaneous last unit, batch failure, duplicates, expiry vs paid race.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

docs/03-database-design.md
