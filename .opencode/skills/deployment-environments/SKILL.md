---
name: deployment-environments
description: Plan Cloudflare Worker Previews, staging, environment bindings, CI and safe deployment.
---
Read docs/deployment-strategy.md and relevant ADR. Verify installed Wrangler/Astro generated config and current official docs. Keep preview bindings explicitly non-production, fake payments and demo mail; stage queues/cron independently. Verify target IDs, origin, secrets requirements, migrations, rollback, CI gates, permissions and costs. No remote action without approval; prepare exact commands and smoke/cleanup plan. Never treat Version URLs as isolated PR previews. Reference: https://developers.cloudflare.com/workers/previews/

Preview scaffolds are hard-disabled. Staging automation is gated off and has not been tested remotely. Require separate clean runners for builds and privileged deployment, trusted artifact provenance and tooling, exact-SHA and current-state checks, and separately approved scoped credentials. Never infer Preview-only authorization from Worker Editor access. See docs/deployment-strategy.md.
