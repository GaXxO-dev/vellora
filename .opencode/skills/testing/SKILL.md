---
name: testing
description: Write unit, runtime integration and browser E2E tests
---

# testing

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Use Vitest for pure rules, Workers integration for D1 and bindings, Playwright on seeded local app. Test negative permission, concurrent stock, duplicate/out-of-order webhook, timeouts. Fake external adapters in CI. Run checks and report exact results.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

https://developers.cloudflare.com/workers/testing/vitest-integration/

Invoke Vitest using `bun run test`, not the built-in `bun test`. Keep Workers integration in workerd using `@cloudflare/vitest-plugin` and `cloudflareTest()`; verify installed-version compatibility.

Add Playwright repeated navigation, reduced motion, back/forward, duplicate request and environment isolation tests as relevant.
