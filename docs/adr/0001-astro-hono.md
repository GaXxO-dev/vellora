# ADR 0001 — Astro fullstack with Hono RPC

Status: proposed baseline, confirm in implementation.

## Decision
Use Astro for SSR and native UI, Hono for typed API. Verify advanced routing at bootstrap; fallback catch-all if blocked. Avoid separate React and tRPC.

## Consequences
Shared types and same origin; adapter lifecycle requires tests.

## Verification
Record installed versions, relevant tests and any deviation in progress/ADR before release.
