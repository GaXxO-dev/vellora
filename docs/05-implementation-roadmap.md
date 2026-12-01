# Implementation roadmap

Execute in small vertical slices, not a single giant agent prompt. Checkboxes track completion only after actual verification. Use `/bootstrap`, `/phase`, `/feature`, `/review`, `/check`. Update this file and ADRs with evidence, not promises. Every task has tests and a commit-sized diff; never commit/push/deploy without user approval.

| Phase | Deliverables and task IDs | Depends | Exit gate |
|---|---|---|---|
| 0 Bootstrap | B01 inventory installed versions + ADR; B02 Bun/strict TS/Oxc; B03 Cloudflare adapter and local workerd; B04 Hono RPC/Zod smoke; B05 Astro UI/Starwind/Tailwind/ClientRouter smoke; B06 Vitest/Playwright/CI; B07 Gitmoji hook and CI; B08 deployment configuration and approved early preview/staging smoke | minimal Astro | clean install, typed API called by Astro script, SSR + cookies + assets + unknown API 404, format/lint/check/test/build/E2E pass; no remote provisioning until explicit approval; B08 remote smoke may be marked blocked until approval |
| 1 Persistence | D01 D1 local binding/types; D02 Drizzle schemas + migrations; D03 deterministic base seed; D04 repository context and scope tests; D05 approved environment isolation and migration smoke | 0 | fresh migrate/seed reproducible; DB integration in workerd |
| 2 Identity/demo | A01 Better Auth; A02 workspace provisioning/guest cookie; A03 demo login role separation; A04 cart identity bridge spike; A05 rate limits + CSRF | 1 | cross-workspace and role negative tests, login/logout cookie round trip, no shared admin |
| 3 Catalog | C01 responsive shell + design tokens; C02 product/category/variant pages; C03 URL facets/search/paging; C04 R2 media adapter and image provenance | 2 | seeded catalog, filter refresh/back, variant SKU, keyboard and mobile tests |
| 4 Admin/inventory | I01 scoped product CRUD/archive; I02 media upload restrictions; I03 inventory movements + SQL invariants/trigger spike; I04 dashboard/low stock | 3 | concurrent and rollback tests; admin cannot affect other workspace/base |
| 5 Cart | K01 cart APIs/RPC; K02 guest persistence; K03 login merge and revision conflict; K04 totals UI + errors | 4 | repeat requests/parallel changes safe, SSR and browser agree |
| 6 Checkout | P01 Stripe adapter fake + sandbox; P02 order snapshot and atomic reservation; P03 checkout attempt idempotency/recovery; P04 signed webhook; P05 expiry/reconciliation; P06 success/cancel UI | 5 | success/reject/expire/duplicate/late event/ambiguous failure tests, manual sandbox smoke when approved |
| 7 Orders | O01 account history/details; O02 admin state transitions; O03 sandbox refunds and explicit restock; O04 shipping simulation | 6 | payment/fulfillment independent, ownership, replay safety |
| 8 Jobs & email | J01 outbox + Queues/DLQ; J02 demo inbox + Cloudflare adapter allowlist; J03 Cron scoped expiry and cleanup; J04 operational logs | 7 | retry/dedupe/failure recovery tests; no arbitrary email |
| 9 Enhancements | E01 favorites/addresses; E02 discounts; E03 FTS5 if useful; E04 analytics/SEO | 8 | must-haves not regressed, scoped tests |
| 10 Release | R01 abuse/security audit; R02 accessibility/performance and responsive; R03 verify existing CI deployment and promotion gates; R04 approved public deploy and smoke; R05 README/case study | 8 (+9 if chosen) | all PRD Must requirements, test evidence, safe public demo, rollback/cleanup documented |

## Phase 0 execution checklist
- [ ] B01 inspect `package.json`, lockfile, Node, Bun and OpenCode versions; verify official compatibility matrix; record versions rather than assuming latest APIs.
- [ ] B02 strict TS, `.oxlintrc.json`, `.oxfmtrc.json` (Astro + compiler-rs), ignores for generated files, scripts `lint`, `format`, `format:check`, `typecheck`, `check`.
- [ ] B03 install adapter and Wrangler using official guidance; local config only, generated binding types, `.dev.vars.example` and gitignore; no live credentials.
- [ ] B04 Hono `GET /api/health` and harmless Zod-validated echo route; typed `hc` client; verify middleware and 404; use `src/fetch.ts` only as documented for installed version.
- [ ] B05 initialize Starwind Astro and Tailwind 4 via official CLI; add one accessible component and native TypeScript interaction; no framework hydration.
- [ ] B06 Vitest unit + Workers runtime smoke + Playwright page/RPC test; CI frozen install, checks, build and E2E; no automatic deploy until approved policy.

Suggested scripts (adapt to actual adapter): `bun run check` = format:check + lint + typecheck + test (unit and integration); `bun run build`, `bun run test:e2e` separate required gates. `bun run cf:types`, `bun run db:generate`, `bun run db:migrate:local`, `bun run db:seed:local`. No remote migrations in general-purpose scripts. Pin toolchain and actions; record exact commands and failures. Avoid generated-file edits.

## Risks / checkpoints
1. Astro advanced routing and adapter lifecycle: verify first; documented catch-all fallback if blocked.
2. D1 batch + inventory all-or-nothing: prove with real runtime before Stripe.
3. Guest cookie vs Astro KV session: prove shared identity and rotation before cart.
4. Demo public abuse: isolate workspaces, quotas, TTL, scoped admin and inbox before release.
5. Payment reconciliation and queue duplicates: test deliberately before public use.
6. Oxc Astro template coverage: keep Astro Check and accessibility tests; no separate ESLint/Prettier/Biome.

## Status template
`Task ID | status | changed files | verification command + result | remaining risk | next task`. Mark blocked if tooling or credentials unavailable; do not invent success. Maintain `docs/progress.md` once implementation begins.

### Phase 0 additional gates — Bun and Vellora
- [ ] Verify Bun and supported Node versions, pin Bun in packageManager and CI, commit bun.lock only; clean `bun install --frozen-lockfile` succeeds.
- [ ] All project and agent commands use Bun; tests invoke Vitest via `bun run test` and Workers integration uses workerd. No forced Bun runtime or unreviewed lifecycle-script trust.
- [ ] Set package/repository slug vellora and visible brand name Vellora; final visual direction remains subject to review.

## Continuous delivery and navigation gates
- [ ] B05 shared ClientRouter in two smoke pages, Starwind/RPC interaction after repeated forward/back navigation, reduced motion, no duplicate requests.
- [ ] B07 integrate provided commit validator and hook after inspecting existing hooks; valid/invalid tests, PR title/range CI and squash protection.
- [ ] B08 verify Worker Previews compatibility with generated Astro config, create CI workflow and environment manifest; owner-approved minimal remote preview and staging smoke before business development (or record blocked gate). No public production needed yet.
- [ ] D05 verify preview D1 migration target, isolated staging/public resources and schema-changing PR policy; no remote provisioning until authorized.
- [ ] A06 verify Better Auth host/origin/cookie separation and Access; noindex nonproduction.
- [ ] C05 verify catalog/PDP shared transition and URL filter back/forward; K05 cart/auth state refresh after navigation; P07 full Stripe redirect and return in staging.
- [ ] J05 stage real Queue/Cron workflows and reconcile; R03 review existing workflows and practice rollback; promote same reviewed SHA only after approval.
Read docs/deployment-strategy.md, docs/git-workflow.md and docs/view-transitions.md. Remote smoke tests must be marked pending/blocked if credentials or approval unavailable; local implementation can continue with documented risk.
