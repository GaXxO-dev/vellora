---
name: astro-architecture
description: Integrate Astro SSR, advanced routing, sessions and Hono on Workers
---

# astro-architecture

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Check installed Astro/adapter APIs; use documented fetch entrypoint and cf middleware. Verify SSR, static assets, API paths, unknown-route JSON, cookies and queue/scheduled events. SSR uses services directly. KV only hints; test shared session bridge. Fallback catch-all only with ADR.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

https://docs.astro.build/en/guides/routing/

Read docs/view-transitions.md; load astro-view-transitions. Shared ClientRouter and lifecycle-safe scripts are required.
