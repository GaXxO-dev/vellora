# Implementation roadmap

Execute in small vertical slices, not a single giant agent prompt. Checkboxes track completion only after actual verification. Use `/bootstrap`, `/phase`, `/feature`, `/review`, `/check`. Update this file and ADRs with evidence, not promises. Every task has tests and a commit-sized diff; never commit/push/deploy without user approval.

| Phase | Deliverables and task IDs | Depends | Exit gate |
|---|---|---|---|
| 0 Bootstrap — complete | B01 inventory installed versions + ADR; B02 Bun/strict TS/Oxc; B03 Cloudflare adapter and local workerd; B04 Hono RPC/Zod smoke; B05 Astro UI/Starwind/Tailwind/ClientRouter smoke; B06 Vitest/Playwright/CI; B07 Gitmoji hook and CI; B08.1 local deployment configuration; B08.2 approved early preview/staging smoke; B08.3 staging automation | minimal Astro | local gates and CI passed; staging deployment and authenticated smoke subsequently passed in the same run; no shared Astro/Hono session required |
| 1 Persistence — complete | D01 D1 local binding/types; D02 Drizzle schemas + migrations; D03 deterministic base seed; D04 repository context and scope tests; D05 approved environment isolation and migration smoke | 0 | fresh migrate/seed reproducible; DB integration in workerd; remote D05 separately approved and verified |
| 2 Identity/demo | A01 Better Auth; A02 workspace provisioning/server-issued opaque guest credential; A03 demo login role separation; A04 SSR/Hono D1 identity resolution; A05 rate limits + CSRF | 1 | cross-workspace, ownership and role negative tests; secure cookie round trip, expiry/revocation/rotation and login/logout tests; no shared admin |
| 3 Catalog | C01 responsive shell + design tokens; C02 product/category/variant pages; C03 URL facets/search/paging; C04 R2 media adapter and image provenance | 2 | seeded catalog, filter refresh/back, variant SKU, keyboard and mobile tests |
| 4 Admin/inventory | I01 scoped product CRUD/archive; I02 media upload restrictions; I03 inventory movements + SQL invariants/trigger spike; I04 dashboard/low stock | 3 | concurrent and rollback tests; admin cannot affect other workspace/base |
| 5 Cart | K01 cart APIs/RPC; K02 guest persistence; K03 login merge and revision conflict; K04 totals UI + errors | 4 | repeat requests/parallel changes safe, SSR and browser agree |
| 6 Checkout | P01 Stripe adapter fake + sandbox; P02 order snapshot and atomic reservation; P03 checkout attempt idempotency/recovery; P04 signed webhook; P05 expiry/reconciliation; P06 success/cancel UI | 5 | success/reject/expire/duplicate/late event/ambiguous failure tests, manual sandbox smoke when approved |
| 7 Orders | O01 account history/details; O02 admin state transitions; O03 sandbox refunds and explicit restock; O04 shipping simulation | 6 | payment/fulfillment independent, ownership, replay safety |
| 8 Jobs & email | J01 outbox + Queues/DLQ; J02 demo inbox + Cloudflare adapter allowlist; J03 Cron scoped expiry and cleanup; J04 operational logs | 7 | retry/dedupe/failure recovery tests; no arbitrary email |
| 9 Enhancements | E01 favorites/addresses; E02 discounts; E03 FTS5 if useful; E04 analytics/SEO | 8 | must-haves not regressed, scoped tests |
| 10 Release | R01 abuse/security audit; R02 accessibility/performance and responsive; R03 verify existing CI deployment and promotion gates; R04 approved public deploy and smoke; R05 README/case study | 8 (+9 if chosen) | all PRD Must requirements, test evidence, safe public demo, rollback/cleanup documented |

## Phase 0 execution checklist
- Phase 0 follow-up (P13, B02/B06/B08): centralize reusable project targets
  without weakening independent deployment guards, and establish verified `@/`
  source imports. See `progress.md` for current verification and limitations.
- [x] B01 inspect `package.json`, lockfile, Node, Bun and OpenCode versions; record verified versions and compatibility in ADR 0011.
- [x] B02 strict TS, Oxc configuration and quality scripts; clean frozen installation verified locally.
- [x] B03 adapter and Wrangler local workerd smoke, generated binding types and local configuration; shared Astro/Hono session is not required. Direct administrative KV marker isolation passed; effective Preview runtime binding remains unverified.
- [x] B04 Hono health, validated echo, typed RPC and JSON 404 verified locally. This smoke does not establish guest identity or CSRF protection.
- [x] B05 Starwind/Tailwind UI, native interaction and two-page ClientRouter smoke verified locally.
- [x] B06 local unit, Workers and Playwright smoke; secret-free CI configured locally.
- [x] B06 GitHub CI execution verified for PR #1 and the resulting main commit.

Suggested scripts (adapt to actual adapter): `bun run check` = format:check + lint + typecheck + test (unit and integration); `bun run build`, `bun run test:e2e` separate required gates. `bun run cf:types`, `bun run db:generate`, `bun run db:migrate:local`, `bun run db:seed:local`. No remote migrations in general-purpose scripts. Pin toolchain and actions; record exact commands and failures. Avoid generated-file edits.

## Risks / checkpoints
1. Astro advanced routing and adapter lifecycle: verify first; any catch-all fallback requires explicit architectural approval.
2. D1 batch + inventory all-or-nothing: prove with real runtime before Stripe.
3. Before cart mutations, prove independent SSR/Hono resolution of the same opaque guest credential against D1, secure cookies, expiry, revocation/rotation, CSRF, ownership and safe merge; Astro session state is not shared.
4. Demo public abuse: isolate workspaces, quotas, TTL, scoped admin and inbox before release.
5. Payment reconciliation and queue duplicates: test deliberately before public use.
6. Oxc Astro template coverage: keep Astro Check and accessibility tests; no separate ESLint/Prettier/Biome.

## Status template
`Task ID | status | changed files | verification command + result | remaining risk | next task`. Mark blocked if tooling or credentials unavailable; do not invent success. Maintain `docs/progress.md` once implementation begins.

### Phase 0 additional gates — Bun and Vellora
- [x] Verify Bun and supported Node versions, pin Bun in packageManager and CI, commit bun.lock only; clean `bun install --frozen-lockfile` succeeds.
- [x] Project commands use Bun; tests invoke Vitest via `bun run test` and Workers integration uses workerd. No forced Bun runtime or unreviewed lifecycle-script trust. The historical Starwind CLI exception is recorded in `progress.md`.
- [x] Set package/repository slug vellora and visible brand name Vellora; final visual direction remains subject to review.

## Continuous delivery and navigation gates
- [x] B05 shared ClientRouter in two smoke pages, Starwind/RPC interaction after repeated forward/back navigation, reduced motion, no duplicate requests.
- [x] B07 local commit validator and hook, with valid/invalid checks.
- [x] B07 PR title/range validation ran in GitHub CI; squash merges were performed.
- [x] B07 inspect remote branch protection and squash/check configuration: the active default-branch ruleset requires PRs and `checks`, blocks deletion and non-fast-forward updates, and the repository allows squash merges only. This is configuration evidence, not an adversarial bypass test; the ruleset requires zero approving reviews.
- [x] B08.1 local environment configuration, generated build inspection and safety checks; remote bindings and Access were subsequently verified under B08.2.
- [x] B08.2 minimal Preview and staging smoke and Access verified. Direct administrative KV marker isolation passed; this does not verify Preview runtime bindings. Production remains undeployed.
- [x] B08.3 staging automation is active: the initial deployment and later manual smoke were verified separately; CI run 47297605540 subsequently passed deployment and authenticated smoke together. Automatic Preview deployment and cleanup are deferred. Production remains undeployed.
- [x] D05 Preview and staging migrations, seed and direct D1 marker isolation verified; all three agreed Preview runtime evidence requirements met, including owner-reported authenticated checks. See `progress.md` for evidence limits. The schema-changing PR policy is documented; production remains undeployed.
- [ ] Before schema-dependent deployments, review the migration and compatibility gate in `docs/deployment-strategy.md`; enforce the documented manual policy until a separately reviewed and tested automated replacement exists.
- [ ] A06 verify Better Auth host/origin/cookie separation and Access; noindex nonproduction.
- [ ] C05 verify catalog/PDP shared transition and URL filter back/forward; K05 cart/auth state refresh after navigation; P07 full Stripe redirect and return in staging.
- [ ] J05 stage real Queue/Cron workflows and reconcile; R03 review existing workflows and practice rollback; promote same reviewed SHA only after approval.
- [ ] R03 before public release, complete and exercise the cross-resource recovery and rollback/roll-forward plan in `docs/recovery-runbook.md`; the isolated D1 drill alone does not establish application recovery or a production RTO/RPO.
Read docs/deployment-strategy.md, docs/git-workflow.md and docs/view-transitions.md. Remote smoke tests must be marked pending/blocked if credentials or approval unavailable; local implementation can continue with documented risk.
