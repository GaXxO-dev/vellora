# ADR 0002 — D1 and Drizzle

Status: proposed baseline, confirm in implementation.

## Decision
Use D1 for authoritative commerce and auth, Drizzle for types and migrations; KV only ephemeral. Prefer SQL batch with abort guards.

## Consequences
Simple Cloudflare integration; limited interactive transactions require careful design.

## Verification
Record installed versions, relevant tests and any deviation in progress/ADR before release.
