# ADR 0002 — D1 and Drizzle

Status: proposed baseline, confirm in implementation.

## Decision
Use D1 for authoritative commerce and auth, Drizzle for types and migrations; KV only ephemeral. Prefer SQL batch with abort guards.

## Consequences
Simple Cloudflare integration; limited interactive transactions require careful design.

## Verification
Record installed versions, relevant tests and any deviation in progress/ADR before release.

## Phase 1 local implementation

The local candidate uses `drizzle-orm` 0.45.4 and `drizzle-kit` 0.31.11,
the `drizzle-orm/d1` driver, and Wrangler-managed SQL migrations. Kit generated
flat SQL and metadata; reviewed custom SQL adds SQLite protections that are not
represented by Drizzle snapshots. Workerd integration and built-Worker tests
exercise the local binding. See `../progress.md` for actual results and
remaining checks. This does not approve any remote database, migration,
credential or deployment.
