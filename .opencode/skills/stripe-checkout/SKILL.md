---
name: stripe-checkout
description: Implement sandbox Checkout, webhook verification and refunds
---

# stripe-checkout

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Use sandbox-only configuration, cards initially, server snapshots, deterministic attempt key. Verify raw body with Workers-compatible crypto, livemode, amount/currency/session. Fulfill only paid events; dedupe transitions; reconcile timeout/expiry and late events. Fake adapter in CI; sandbox smoke approved.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

https://docs.stripe.com/checkout/fulfillment
