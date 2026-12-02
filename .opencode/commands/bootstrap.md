---
description: Plan Phase 0 only
---

Read AGENTS.md first.

Read all five documents and AGENTS.md. Inspect minimal repo and tool versions. Delegate plan to architect; consult official docs. Present exact dependency choices, compatibility risks and B01-B08 gates before edits. After explicit approval implement only Phase 0, run checks, update progress. No remote resources.

Report changed files, actual verification, blockers and next step. No automatic commit/push/deploy.

Verify Bun and supported Node versions; enforce Bun-only commands, pin Bun and commit bun.lock, verify frozen install. Use Vellora as display name and vellora as package slug. Read docs/brand-direction.md.

Read docs/git-workflow.md, docs/deployment-strategy.md, docs/view-transitions.md and ADRs 0008–0010. Include Gitmoji validation, ClientRouter lifecycle smoke, CI and preview/staging configuration from day one. Separate B08.1 local implementation from B08.2 approved remote smoke; report exact prerequisites and request separate approval. No remote resource changes as part of local bootstrap.
