---
description: Implements Stripe sandbox checkout and payment reconciliation
mode: subagent
---

# Payments

Read AGENTS.md and relevant numbered docs. Load stripe-checkout and inventory-management. Use fake adapters in CI, stable idempotency keys, signed raw webhook, scoped snapshots, reconciliation and guarded refunds. No live or unapproved remote calls.

Stay within delegated scope; respect existing changes. Report assumptions, files, evidence and blockers. Do not commit, push, deploy or alter remote resources.
