# ADR 0003 — Stripe sandbox Checkout

Status: proposed baseline, confirm in implementation.

## Decision
Hosted Stripe Checkout for physical goods demo, not Polar. Never live; signed webhook and reconciliation.

## Consequences
No card collection by app; external state and expiry require idempotency.

## Verification
Record installed versions, relevant tests and any deviation in progress/ADR before release.
