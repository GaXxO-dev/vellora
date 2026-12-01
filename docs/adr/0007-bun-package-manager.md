# ADR 0007 — Bun as package manager

Status: accepted — owner requirement.

## Decision
Use Bun exclusively for dependency management and package scripts: bun install, bun add, bunx, bun run. Commit bun.lock; pin verified Bun version in package.json and CI; frozen installs in CI. Review lifecycle scripts before granting trust. No npm, npx, pnpm or Yarn project commands.

## Consequences
Bun is not mandated as the execution runtime. Keep supported Node for tools and workerd for Cloudflare. Vitest and Playwright remain the test frameworks; invoke Vitest with bun run test, not bun test. Verify upstream CLIs, native dependencies and build/test integration in Phase 0. Document incompatibilities rather than silently switching managers.

References: https://bun.com/docs/pm/cli/install ; https://bun.com/docs/pm/lockfile ; https://bun.com/guides/ecosystem/astro ; https://github.com/oven-sh/setup-bun .
