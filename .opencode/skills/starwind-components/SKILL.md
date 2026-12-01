---
name: starwind-components
description: Build Astro Starwind UI components and Tailwind 4 design system
---

# starwind-components

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Consult upstream Astro-specific components and skills; install only needed layers/components using verified CLI. Use native scripts, no JSX, semantic tokens, keyboard/focus, labels, loading/error/empty states, responsive tests. Preserve local customizations.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

https://starwind.dev/docs/frameworks/astro/

Apply Vellora design tokens and component customizations per docs/brand-direction.md. Use verified bunx CLI commands and avoid default demo styling.

Verify installed component runtime after Astro ClientRouter navigation and deferred content; avoid double initialization.
