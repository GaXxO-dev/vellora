---
name: starwind-components
description: Build Astro Starwind UI components and Tailwind 4 design system
---

# starwind-components

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Consult upstream Astro-specific components and skills; install only needed layers/components. Use native scripts, no JSX, semantic tokens, keyboard/focus, labels, loading/error/empty states, responsive tests. Preserve local customizations.

### CLI safety: installed `starwind` 3.7.0

The following read-only checks were run from the project root against the installed package, not a downloaded `@latest`:

```sh
bun node_modules/starwind/dist/index.js --version
bun node_modules/starwind/dist/index.js --help
bun node_modules/starwind/dist/index.js add --help
bun node_modules/starwind/dist/index.js init --help
```

Version was `3.7.0`. `add` supports `--framework astro` and `-m, --package-manager bun`; standalone `init` does **not** expose a package-manager option. The installed source confirms that `add` passes the selected manager to automatic initialization if `starwind.config.json` is missing. Without `--yes`, it prompts first; with `--yes`, it automatically initializes and may migrate a legacy configuration. Initialization can install dependencies and change configuration, styles and aliases. Do not treat `add` as a read-only operation.

Source inspection also shows manager detection checks local lockfiles in order pnpm, yarn, Bun, npm; in a detected workspace it then checks ancestor lockfiles, followed by the invoking tool's user agent, finally defaulting to npm. `packageManager` in `package.json` is not used by this detection function. The earlier temporary-directory npm invocation reported in `docs/progress.md` is consistent with the npm fallback when there was no recognized lockfile or Bun user agent; its exact environment was not captured, so this is not a proven cause.

Before any future component installation:

1. Inspect the installed version, help, project/ancestor lockfiles, `starwind.config.json`, existing components, stylesheet, aliases and dependencies; do not assume `bunx` alone controls subprocesses. This repository had `bun.lock` but no `starwind.config.json` at this investigation.
2. Prefer the official manual setup below when automatic initialization would touch existing work. Adapt it to existing paths and pinned dependencies; do not replace existing CSS, config or components. Review lifecycle scripts before installing only necessary packages with Bun. The manual guide's example registry version and dependency list are documentation examples, not evidence of compatibility with this project's installed version.
3. If an installation is separately in scope, first establish a reviewed compatible Astro configuration and inspect expected writes and dependency changes. An illustrative command, **not executed or end-to-end verified here**, is `bun node_modules/starwind/dist/index.js add <component> --framework astro --package-manager bun`. Avoid `--yes`, `--overwrite`, `--all` and Pro setup; decline unexpected init/migration and stop if behavior differs. The explicit manager limits selection in inspected paths, but does not prove every possible subprocess or all resulting changes are safe.
4. Review the complete diff, lockfile and dependency versions; preserve existing customizations. Test the actual component and its ClientRouter lifecycle. If configuration cannot be established without unwanted changes, stop and document the blocker rather than forcing the CLI.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

- CLI: https://starwind.dev/docs/getting-started/cli/
- Manual setup: https://starwind.dev/docs/getting-started/manual-setup/
- Astro integration: https://starwind.dev/docs/frameworks/astro/
- Runtime: https://starwind.dev/docs/runtime/

The manual setup describes the Astro adapter, project config, shared stylesheet, alias, Tailwind Vite plugin and layout stylesheet/theme integration. Reconcile those instructions with the existing project instead of blindly reproducing its examples. Apply Vellora design tokens and component customizations per docs/brand-direction.md; avoid default demo styling.

Verify installed component runtime after Astro ClientRouter navigation and deferred content; avoid double initialization.
