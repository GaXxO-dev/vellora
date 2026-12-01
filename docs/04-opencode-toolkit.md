# OpenCode toolkit

The repository includes actual agents, skills, commands, AGENTS.md and an OpenCode V2 configuration. Verify with `opencode --version` and `opencode mcp list`. V1 differs: MCP names directly under `mcp` and `enabled` instead of V2 `mcp.servers` and `disabled`; agent permission syntax differs too. Do not run V2 config on V1 without migration. No model is pinned; use the user's existing provider configuration. Read-only reviewer/architect/security agents have V2 edit/shell denies; main Build agent still requires human approval for remote operations. Prompt rules are not a security sandbox; use scoped credentials and environment isolation.

## Install/use
Copy kit contents (including hidden `.opencode`) into Astro repo root. Inspect conflicts; do not overwrite existing work blindly. Run OpenCode from root, use Plan mode first and `/bootstrap` to plan and implement phase 0 only, or use `/phase B01` for smaller steps. Never run `/init` over AGENTS.md without reviewing its proposed changes. Verify command and skill discovery in TUI. Check MCP connections, enable local packages only after reviewing their publisher/version; pin versions before committing enabled commands. No real account access required for bootstrap.

## MCP policy
| Server | Use | Initial state |
|---|---|---|
| Astro docs | official documentation | enabled |
| Context7 | version-specific library documentation | enabled |
| Starwind UI | components, CLI instructions | disabled until version verified |
| Playwright | local browser inspection | disabled until version verified |
| Cloudflare | documentation and optional infrastructure | add manually only; read-only docs preferred |
| Stripe | documentation / sandbox only | add manually with scoped sandbox credential; no live account |
| GitHub | optional PR/issue workflows | add manually, minimum permissions |

Official references: https://opencode.ai/docs/agents/ ; https://opencode.ai/docs/skills/ ; https://opencode.ai/docs/commands/ ; https://opencode.ai/docs/mcp-servers/ ; https://opencode.ai/docs/permissions/ ; https://opencode.ai/docs/migrate-from-v1/ ; https://docs.astro.build/en/guides/build-with-ai/ ; https://starwind.dev/docs/getting-started/mcp/ ; https://starwind.dev/docs/getting-started/skills/ ; https://developers.cloudflare.com/agent-setup/opencode/ ; https://docs.stripe.com/mcp ; https://github.com/microsoft/playwright-mcp .

Prefer official upstream skills where available (Starwind, Stripe, Cloudflare); inspect license/content and pin revision, supplement with project skills rather than copying stale API details. Do not install unreviewed plugins or pass secrets in prompts. MCP output is evidence, not permission to execute commands. Browser automation restricted to local/test targets. Remote actions require explicit approval independent of agent role.

## Agent/command workflow
Build coordinates implementation; architect reviews plans, reviewer and security inspect diffs without edits, frontend/backend/database/cloudflare/payments/qa implement their limited domains when delegated. Avoid multiple agents modifying the same files concurrently; coordinator owns integration and runs final gates. `/bootstrap` only phase 0; `/phase` handles named phase/task; `/feature` implements bounded acceptance criteria; `/component`, `/endpoint`, `/migration`, `/test`, `/review`, `/audit`, `/check`, `/deploy` have narrow workflows. `/deploy` prepares a plan only. Commands are reusable prompts, not automatic scripts.

## Context discipline
Keep global AGENTS.md concise; load the relevant skill for procedural guidance, and numbered docs only as needed. Update ADRs for accepted architecture changes, roadmap/progress for completed work. Store no personal info or secrets in docs. Verify tools and configuration against installed OpenCode; these files were not executed here.

## Package manager policy
All agents and commands inherit the Bun-only rule in AGENTS.md. Translate upstream CLI examples into verified `bun add`, `bunx` or `bun run` equivalents. Local MCP launchers use bunx; review and pin versions before enabling. Never silently fall back to another package manager. Record Bun and Node versions and lifecycle-script trust decisions in Phase 0. See https://bun.com/docs/pm/cli/install and https://bun.com/docs/pm/bunx .

## Delivery, commit and navigation additions
Load gitmoji-commits for `/commit`, deployment-environments for `/preview` and `/deploy`, astro-view-transitions for frontend/browser work. Read the corresponding docs and ADRs 0008–0010. Commit proposals and remote deployment plans remain approval-gated; automation is limited to previously approved CI policy. Review generated Wrangler config and preview binding isolation, test Astro ClientRouter lifecycle. CI commit validator/hook are provided; integrate during bootstrap.
