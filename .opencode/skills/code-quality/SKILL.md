---
name: code-quality
description: Configure and run Oxlint, Oxfmt, Astro Check and CI gates
---

# code-quality

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Use compiler-rs and Astro option in Oxfmt; verify current configuration schema. Oxlint does not fully lint Astro templates: retain Astro Check, axe and tests. Use `bun install --frozen-lockfile` and committed `bun.lock`, generated ignores and scripts. No separate ESLint/Prettier/Biome.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

https://oxc.rs/compatibility

Use `bun run <script>` for checks and `bun run test` for Vitest. Pin Bun in CI, use oven-sh/setup-bun, keep only bun.lock and retain supported Node for tooling. Review lifecycle scripts before trusting a dependency.

Read docs/git-workflow.md and docs/deployment-strategy.md. Verify Gitmoji hook/range/title gates; CI first, deployment separately authorized.
