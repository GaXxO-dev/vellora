---
name: cloudflare-workers
description: Configure local Workers, R2, KV, queues and email
---

# cloudflare-workers

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Verify Wrangler/adapter versions and generated bindings. Before any Cloudflare remote mutation, obtain explicit user approval for the specific operation and its scope; if approval has not already been given, ask and wait. Do not infer approval from read-only access or from authorization for another operation. Scope R2 keys; limit uploads; queue at-least-once with dedupe and DLQ, outbox reconciliation, cron bounded cleanup. Demo inbox by default; real email only allowlisted.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

https://developers.cloudflare.com/workers/

Read docs/deployment-strategy.md and load deployment-environments. Explicit non-production preview bindings, separate staging for cron/queue consumers.
