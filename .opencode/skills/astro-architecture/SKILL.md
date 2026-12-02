---
name: astro-architecture
description: Integrate Astro SSR, advanced routing, sessions and Hono on Workers
---

# astro-architecture

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Check installed Astro/adapter APIs; use documented fetch entrypoint and cf middleware. Verify SSR, static assets, API paths, unknown-route JSON and queue/scheduled events as applicable. SSR uses services directly. Follow ADR 0012: Astro Sessions/KV are optional temporary hints, not shared with Hono or authoritative; future SSR and Hono independently resolve a secure opaque guest credential against D1. Test cookie and identity lifecycle when implemented, not as a Phase 0 smoke guarantee. Fallback catch-all only with ADR.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

https://docs.astro.build/en/guides/routing/

Read docs/view-transitions.md; load astro-view-transitions. Shared ClientRouter and lifecycle-safe scripts are required.
