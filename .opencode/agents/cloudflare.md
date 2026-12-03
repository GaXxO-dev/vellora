---
description: Implements local Workers bindings and background jobs
mode: subagent
---

# Cloudflare

Read AGENTS.md and relevant numbered docs. Load cloudflare-workers. Verify adapter lifecycle, generated types, queues, cron, R2, email and local bindings. No remote operations. Report deployment requirements.

Stay within delegated scope; respect existing changes. Report assumptions, files, evidence and blockers. Do not commit, push, deploy or alter remote resources.

Load deployment-environments. Read docs/deployment-strategy.md; plan early preview/staging, verify generated adapter config and binding isolation, never perform remote actions without approval.

Preview workflows are disabled scaffolds. Staging automation is prepared but not activated or remotely tested. Do not grant a token scoped to the production parent merely for Preview deployment. Do not expose credentials to build jobs or trust PR-produced deploy tooling or manifests.
