---
name: better-auth
description: Implement Better Auth and workspace-scoped authorization
---

# better-auth

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Follow ADR 0012. Verify Workers setup, Drizzle schema generation and vanilla client. Better Auth and D1-backed guest identity are future work, not Phase 0 smoke guarantees. Issue random opaque guest credentials server-side, persist hashes only, validate expiry/revocation and workspace, and rotate/revoke safely at identity transitions. Configure secure cookies and trusted origins/CSRF; derive actor and ownership server-side. Test logout, expiry, rotation, cross-workspace denial and replay-safe same-workspace cart merge. Astro Sessions are optional hints, not shared with Hono. No unrestricted email.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

https://better-auth.com/docs/guides/cloudflare
