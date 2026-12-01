---
name: hono-rpc
description: Implement typed Hono routes, Zod schemas and browser clients
---

# hono-rpc

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Define Zod input; validate params/query/json; enforce actor/scope; delegate services; return explicit statuses and stable error shape. Chain routes, export AppType and import type in browser hc client. Test inferred client and actual HTTP. Avoid loopback SSR.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

https://hono.dev/docs/guides/rpc
