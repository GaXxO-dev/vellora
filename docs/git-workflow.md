# Git workflow and Gitmoji

Status: accepted convention; enforcement integration pending Phase 0. Source: https://gitmoji.dev/specification and https://gitmoji.dev/ (reviewed 2026-12-01).

Use a short-lived `feat/...`, `fix/...`, `docs/...` or `chore/...` branch and a pull request into protected `main`. No permanent develop branch is required. Prefer squash merging with an approved Gitmoji PR title; require checks before merging. Staging is promoted from a tested main commit, then the same reviewed revision is promoted to public demo after approval. Keep deployment revision traceability; environment-specific builds may differ. Never rewrite existing history merely to adopt this convention.

## Commit format

`<unicode gitmoji> [(scope): ]<Imperative English summary>`

Use one official Gitmoji, optional lowercase scope (e.g. catalog, cart, auth, db, ci, ui, agents), concise imperative English subject without trailing period, ideally <=72 characters. Body optional for rationale, breaking changes and verification. Do not mix Conventional Commits prefixes or emoji shortcodes into the subject. No custom robot emoji. Choose the intent, not the file extension. This project uses a curated subset of official Gitmoji; expand it via reviewed changes, not arbitrary emoji.

| Emoji | Intent | Example |
|---|---|---|
| 🎉 | Initialize | 🎉 Initialize Vellora |
| ✨ | Feature | ✨ (catalog): Add product filters |
| 🐛 | Bug | 🐛 (cart): Fix quantity updates |
| 🎨 | Structure | 🎨 (api): Organize route handlers |
| 💄 | UI styles | 💄 (store): Refine product cards |
| 💫 | Transitions | 💫 (ui): Add product transitions |
| ♻️ | Refactor | ♻️ (auth): Extract session service |
| ⚡️ | Performance | ⚡️ (catalog): Optimize D1 queries |
| 🔒️ | Security fix | 🔒️ (auth): Fix session exposure |
| 🛂 | Authorization | 🛂 (admin): Enforce role permissions |
| ✅ | Tests | ✅ (checkout): Cover payment failures |
| 📝 | Docs | 📝 (agents): Update agent instructions |
| 🗃️ | Database | 🗃️ (db): Add reservation schema |
| 👷 | CI | 👷 (ci): Add preview workflow |
| 🚀 | Deployment | 🚀 Deploy staging revision |
| 🔧 | Configuration | 🔧 (oxc): Configure lint rules |
| 🔨 | Dev scripts | 🔨 (agents): Add commit command |
| ➕ / ➖ | Add/remove dependency | ➕ Add Stripe SDK |
| ⬆️ / ⬇️ / 📌 | Upgrade/downgrade/pin | 📌 Pin Wrangler |
| ♿️ | Accessibility | ♿️ (ui): Improve keyboard focus |
| 🏗️ | Architecture | 🏗️ (api): Establish domain boundaries |
| 🌱 | Seed data | 🌱 (db): Seed furniture catalog |
| ⏪️ / 🔀 / 🔖 | Revert/merge/release | ⏪️ Revert cart change |
| 🔥 / 🚚 / 🍱 | Remove/move/assets | 🍱 Add catalog photos |
| 🏷️ / 💥 / 💚 | Types/breaking change/CI fix | 💚 Fix CI build |
| 📱 / 🚸 / 🔍️ / 🚨 / 🤡 / 🙈 / 🧪 / 🚩 / 🔊 / 🥅 | Responsive/UX/SEO/lint fixes/mocks/ignore/tests/flags/logging/error handling | 📱 Improve mobile catalog |

## Enforcement

Starter includes `scripts/validate-commit.ts` (Bun, no deps), `.githooks/commit-msg`, and `/commit`. Hook is opt-in: after inspecting existing hooks, `git config --local core.hooksPath .githooks`; ensure executable bit on Unix. Do not override an existing hook path without migrating its behavior. Test valid and invalid samples; add `bun run check:commits` script during bootstrap if useful. Validator supports `--file <path>` and `--range <base>..<head>`, and `--subject <subject>`. Validate PR commits after fetching base/head history and PR title separately (pass via env, never interpolate untrusted strings into shell commands). Configure squash title to use the PR title, validate on edits, and validate newly introduced main commits before deployment. Bot/merge commits must be compliant or documented explicit exceptions; never silently skip validation, and do not retroactively reject pre-adoption history. The hook is not a security boundary: CI is authoritative. Imperative English and intent require human review.

OpenCode: inspect status/diff and staged content, propose logical commits with paths and subjects, check secrets and verification, obtain approval before staging/committing or pushing. Never stage unrelated changes or use force push/reset/commit --no-verify without specific authorization. Never claim a commit exists without checking.
