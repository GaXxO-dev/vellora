# Software architecture

Status: target architecture; validate installed APIs during implementation. Phase 0 contains a non-production routing smoke, not the identity or security controls below. See PRD, database design, roadmap and docs/adr/.

## Context and stack
Astro fullstack (SSR + prerender where safe), Starwind UI Astro components and Tailwind CSS 4, TypeScript strict, native HTML/CSS/TS and Web Components where useful. Hono + Hono RPC + Zod and @hono/zod-validator. Better Auth + Drizzle SQLite adapter + Cloudflare D1. Astro Sessions/KV for ephemeral visitor reference; D1 for authoritative carts, auth and business state. Stripe Checkout sandbox, R2, Queues, Cron, Email Service, Turnstile, Workers Observability and Web Analytics (privacy-conscious). Bun, Wrangler, Drizzle Kit, Oxlint/Oxfmt, Astro Check, Vitest/Workers integration, Playwright/axe-core, GitHub Actions, Renovate. No frontend framework, Redis, separate CMS, microservices or Docker requirement.

```mermaid
flowchart TD
  B[Browser: Astro HTML and native TS] --> W[Cloudflare Worker]
  W --> A[Astro pages and SSR]
  W --> H[Hono /api]
  A --> S[Domain services]
  H --> S
  H --> BA[Better Auth]
  BA --> DB[(D1)]
  S --> DB
  A --> KV[(KV session hints)]
  S --> R2[(R2 media)]
  S --> ST[Stripe sandbox]
  ST -->|signed webhook| H
  DB --> O[Outbox dispatcher / cron]
  O --> Q[Queues]
  Q --> E[Idempotent jobs / demo inbox or email]
```

## Repository shape
```
src/
  components/{ui,store,admin,shared}/
  layouts/ pages/ styles/
  modules/{catalog,cart,inventory,checkout,orders,payments,customers,shipping,discounts,demo}/
  server/{api,auth,db,middleware,integrations,jobs}/
  lib/                 # browser-safe clients only
  fetch.ts             # Astro advanced routing, if supported by installed versions
  worker.ts            # custom entrypoint only if adapter requires it for queue/scheduled
  middleware.ts
scripts/ tests/{unit,integration,e2e,fixtures}/ drizzle/ docs/ .opencode/
```
Each module can contain schema, repository, service, validator, routes and errors as needed. Do not generate empty abstractions. Domain services receive explicit actor/workspace and dependency context, not framework globals. Repositories use Drizzle, parameterized SQL for critical paths, and mandatory workspace scoping. Schema barrel exports all tables to Drizzle Kit. Browser imports server types only (`import type`).

Cross-directory application imports use `@/` for `src/`, configured in `tsconfig.json`.
Astro resolves this mapping; standalone Vitest configurations enable Vite's
`resolve.tsconfigPaths`. Tests and Bun scripts may use it for `src/` where
their actual execution path has been verified; Playwright test files also use
the mapping. Same-directory imports may remain relative. This is not a universal
runtime alias: configuration files, CSS and other tools must use a verified
resolver or relative paths. Alias syntax does not permit browser imports of
server implementation or deployment trust anchors.

## Request lifecycle and routing
Bootstrap spike: check current Astro/adapter compatibility, use documented `src/fetch.ts` advanced routing Hono integration and Cloudflare `cf()` handler where appropriate. Verify entrypoint via build and real workerd local request, not just TS. Explicitly mount API and auth/webhooks, then let Astro handle pages. Preserve Astro cookies, request context, cache headers, static assets and 404s; ensure `/api/*` unknown routes return JSON 404. Test queue/scheduled exports with installed adapter. If direct routing is blocked, use Astro catch-all API endpoint delegating to Hono as a temporary documented fallback, retaining RPC.

SSR calls services directly without loopback HTTP. Browser uses `hc<AppType>(...)` and chained Hono route definitions with explicit statuses; confirm generated paths with compile-time and HTTP tests. Auth uses Better Auth vanilla client. JSON error contract `{ error: { code, message, requestId, fields? } }`; expected errors use 400/401/403/404/409/429; unexpected errors log sanitized context and return generic 500. Validate queries, JSON, params, env and job payloads with Zod; signed webhook uses raw body before parsing. No CORS needed for same origin; validate Origin/CSRF on cookie-authenticated mutations, with separate verified webhook handling.

## Sessions and demo isolation
ADR 0012 selects Better Auth for future authenticated identities and sessions in D1. A separate server-generated cryptographically random, high-entropy opaque guest credential, carried in a host-only HttpOnly Secure SameSite=Lax cookie in HTTPS deployments, is independently resolved by SSR and Hono against a hashed token record in D1. Configure cookie path, expiry and environment-specific host/origin carefully; local HTTP exceptions must not weaken deployed settings. Reject malformed, unknown, expired or revoked credentials and inactive workspaces; never log or persist the raw token. Rotate and revoke on login, privilege/role changes and logout as appropriate, with failure-safe sequencing.

Astro Sessions/KV may hold temporary UI hints only; Hono does not share the Astro session context and no shared-session bridge is required. D1 is the future authority for guest, auth and business state. Derive actor and workspace server-side for every request; enforce ownership and membership on scoped reads and writes, never trust a client workspace or role. Protect cookie-authenticated mutations with verified origin and CSRF defenses, with separately verified webhooks. On login, merge only verified guest and customer carts in the same authorized workspace, atomically and replay-safely, with concurrency and revocation handled; reject cross-workspace merges. Workspace demo admin is not a maintainer. Demo login creates isolated identities; no external email needed. Cleanup is scoped and resumable.

These are requirements for future identity/cart phases, not implemented security guarantees of the non-production Phase 0 smoke. Validate lifecycle, cookie behavior, origin/CSRF, authorization and merge failure paths in workerd and browser tests before enabling mutations.

## API contract outline
| Method/path | Purpose | Authorization |
|---|---|---|
| GET /api/products, /products/:slug | published catalog/filter | public/base or scoped |
| GET /api/cart | current cart | guest/customer scoped |
| POST /api/cart/items | add variant/quantity | scoped + CSRF |
| PATCH, DELETE /api/cart/items/:id | adjust/remove | owner + CSRF |
| POST /api/checkout | reserve, create/reuse checkout | scoped + CSRF + rate limit |
| GET /api/orders/:id | status | owner or scoped admin |
| GET /api/account/orders | order list | customer |
| GET/POST /api/auth/* | Better Auth | auth handler |
| POST /api/webhooks/stripe | verified provider events | signature, sandbox account |
| /api/admin/products, /inventory, /orders, /media | scoped CRUD/operations | demo admin or maintainer with scope |
| POST /api/demo/start | create workspace | abuse protections |

## Payments and distributed failure handling
Stripe sandbox only; separate local and deployed sandbox credentials, validate configured keys and event `livemode=false` (do not rely on prefix alone for authorization). Use hosted Checkout, card only, no card data stored. Create stable checkout attempt and immutable order snapshot + reservations in one atomic DB operation, then call Stripe outside transaction with deterministic idempotency key and order metadata. Validate redirect origin from configuration, never client input. Persist returned session ID; recover crash after API success via idempotent retry/reconciliation. On ambiguous timeout do not release reservation prematurely; retrieve/resolve provider state. Release only after definitive expired/failed/cancelled state; cancel by expiring session if still open and checking result. Success page reads server order state, never fulfills.

Verify raw body and Stripe signature with SDK's Workers-compatible async crypto; check expected sandbox/account, event object/session ID, currency and total against snapshot. `checkout.session.completed` is not always paid: check payment_status; handle delayed states if enabled later. Event dedupe + transition guard + inventory movements + outbox in same D1 commit. Different events for same order must also be idempotent. Return 2xx only after durable persistence/processing or durable inbox acceptance. Retry failures, reconcile late/out-of-order events and DLQ. Refunds have own status and idempotency key; restocking is explicit return/cancellation action, not automatically on refund. Never use live Stripe, never store full payment payload indefinitely.

## Cloudflare resources and environments
| Binding (proposed) | Resource | Use |
|---|---|---|
| DB | D1 | auth + scoped transactional business state |
| SESSION | KV | Astro session hints; confirm adapter binding naming |
| MEDIA | R2 | seeded and workspace media; prefix by scope; private by default |
| JOBS | Queue | idempotent tasks and outbox dispatch |
| EMAIL | Email Service | real adapter only with allowlist, otherwise demo inbox |
| APP_MODE / APP_ORIGIN | vars | demo guard and trusted redirect origin |
| BETTER_AUTH_SECRET / STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET / TURNSTILE_SECRET_KEY | secrets | per environment, never committed |

Local workerd bindings and seed; isolated CI fixtures; deployed preview/staging resources separate from public demo. Wrangler generated types, `nodejs_compat` only as documented/needed, pinned compatibility date. No remote resource provisioning, migration, deploy, deletion, real mail or Stripe mutation without explicit approval. Use separate queue consumer Worker only if adapter integration requires it, still same repo. Configure retries + DLQ; outbox poll by cron, lease/claim safely, duplicate publication tolerated. Jobs use stable deduplication keys. Cron handles expiry/reconciliation, not blind release. R2 uploads authenticated, bounded byte size/type, verify signature or decode raster; no arbitrary SVG/HTML, no cross-scope access, safe cache headers.

## Cache, SEO, UX and security
Public base catalog can be cacheable; never cache workspace, account, admin, auth, cart or checkout responses across users. Use private/no-store for personalized routes, Vary only where correct. Server Islands optional for cart count; verify not leaking identifiers. Invalidate catalog cache after relevant changes, or skip cache until measured. Sitemap and structured data only for intended public catalog; demo noindex by default (explicit portfolio choice). CSP tailored to hosted checkout and Turnstile, HSTS at production HTTPS, Referrer-Policy, MIME sniffing protection, secure cookies, rate limits, audit logs, request IDs, no secrets/PII in logs. Prefer fake addresses and email; demo inbox owner-scoped. Accessibility via semantic HTML, labels, focus, axe + manual keyboard. Track p95 latency and DB rows read, queue retries, checkout mismatches and rate-limit costs; no real revenue reporting.

## Quality and delivery
Oxfmt with Astro support and compiler-rs; Oxlint for supported scripts; Astro Check and axe/manual tests cover template gaps. Unit Vitest for pure rules; Cloudflare Vitest integration using `@cloudflare/vitest-plugin` and `cloudflareTest()` for D1/Workers and Hono; Playwright on local seeded environment. Verify installed-version compatibility. Stripe fake adapter for routine CI, explicit sandbox smoke tests, Stripe CLI for signed event forwarding. Pin dependency versions, Bun version and bun.lock; retain Node version from installed Astro/tool requirements. CI uses oven-sh/setup-bun and `bun install --frozen-lockfile`. Run scripts with `bun run`, including Vitest via `bun run test`. Keep workerd as application runtime; review lifecycle-script trust. CI gates: format/lint/typecheck/unit+integration/build/E2E, deploy separate manual approval. Capture test output and known limitations; migrations additive where possible and rollback plan (DB data changes not reverted by Worker rollback). No secrets in repo or agent prompts.

## Official implementation references
- Astro routing: https://docs.astro.build/en/guides/routing/ ; adapter: https://docs.astro.build/en/guides/integrations-guide/cloudflare/ ; sessions: https://docs.astro.build/en/guides/sessions/
- Starwind Astro: https://starwind.dev/docs/frameworks/astro/ ; Hono RPC: https://hono.dev/docs/guides/rpc ; Zod: https://zod.dev/
- D1 batch: https://developers.cloudflare.com/d1/worker-api/d1-database/ ; Drizzle: https://orm.drizzle.team/docs/sqlite/connect-cloudflare-d1
- Better Auth: https://better-auth.com/docs/guides/cloudflare ; Stripe: https://docs.stripe.com/checkout/fulfillment ; https://docs.stripe.com/webhooks
- Cloudflare Queues/R2/KV/Email: https://developers.cloudflare.com/queues/ ; https://developers.cloudflare.com/r2/ ; https://developers.cloudflare.com/kv/ ; https://developers.cloudflare.com/email-service/
- Oxc: https://oxc.rs/docs/guide/usage/formatter/language-support ; https://oxc.rs/compatibility ; testing: https://developers.cloudflare.com/workers/testing/vitest-integration/ ; https://playwright.dev/

## Accepted delivery and navigation architecture (supersedes generic preview guidance)
Use `docs/deployment-strategy.md` for Worker Previews, explicit bindings, early CI/CD, independent staging and promotion. `docs/view-transitions.md` governs shared ClientRouter layouts, lifecycle, fallback, reduced motion and state safety. `docs/git-workflow.md` governs Gitmoji and PR gates. ADRs 0008–0010 record these decisions. No automatic production deploy or credentials in untrusted builds.
