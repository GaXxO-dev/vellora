---
name: better-auth
description: Implement Better Auth and workspace-scoped authorization
---

# better-auth

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Verify Workers setup, Drizzle schema generation and vanilla client. Configure secure cookies/trusted origins; derive actor server-side; keep sessions in D1. Isolate demo roles, rotate guest tokens, test logout/session expiry and cross-workspace denial. No unrestricted email.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

https://better-auth.com/docs/guides/cloudflare
