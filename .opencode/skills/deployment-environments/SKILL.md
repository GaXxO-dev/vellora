---
name: deployment-environments
description: Plan Cloudflare Worker Previews, staging, environment bindings, CI and safe deployment.
---
Read docs/deployment-strategy.md and relevant ADR. Verify installed Wrangler/Astro generated config and current official docs. Keep preview bindings explicitly non-production, fake payments and demo mail; stage queues/cron independently. Verify target IDs, origin, secrets requirements, migrations, rollback, CI gates, permissions and costs. No remote action without approval; prepare exact commands and smoke/cleanup plan. Never treat Version URLs as isolated PR previews. Reference: https://developers.cloudflare.com/workers/previews/
