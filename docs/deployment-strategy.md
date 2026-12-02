# Deployment strategy — Cloudflare Workers

Accepted architecture, reviewed against official documentation 2026-12-01. No resources provisioned by this kit. Verify installed Wrangler and Astro adapter support before implementing; inspect generated configuration, including `previews` preservation and build output routing. If incompatible, stop, record evidence, and propose a separate non-production Wrangler environment fallback.

## Environments

| Environment | Trigger | State | Payments / mail |
|---|---|---|---|
| Local | bun run dev / local built preview | workerd emulated bindings, deterministic seed | fake / demo |
| CI | PR and main checks | disposable local fixtures | fake / demo |
| PR preview | approved trusted PR after CI | Worker Preview named pr-N, preview-only bindings | fake / demo |
| Staging | reviewed main revision | separate Worker `vellora-staging`, separate D1/KV/R2/queues/secrets as introduced | fake or dedicated Stripe sandbox / demo |
| Production | explicit approved promotion of tested revision | Worker `vellora`, independent D1/KV/R2/queues/secrets | separate Stripe sandbox / demo |

`APP_ENV` identifies deployment context; `APP_MODE=demo` and `EMAIL_MODE=demo` are required everywhere by the current runtime schema. `PAYMENTS_MODE=fake` is required locally, in tests and previews; staging and production permit `fake` or `sandbox`. An allowlisted email adapter is future work and `EMAIL_MODE=allowlisted` is not currently accepted. No live Stripe credentials or real payments; sandbox integration and its credential validation are future work. Never share credentials, Stripe webhook signing secrets, or writable resources with public production. Local and CI never access remote bindings. Use exact trusted origins and host-only cookies; preview/staging are noindex and Access-protected; no wildcard `*.workers.dev` trust. Future Better Auth baseURL and trustedOrigins must match the actual host; do not disable origin/CSRF checks. Stripe success/cancel URLs must come from trusted config, not Host or client values. Future staging webhook access requires a narrowly scoped non-interactive exception and signature verification; keep other routes protected. Noindex is not authentication.

ADR 0012 makes D1 the future authority for server-issued opaque guest credentials, independently resolved by Astro SSR and Hono. Astro Sessions/KV are optional UI hints, not shared identity or authorization. The current smoke does not implement these controls; guest mutations remain blocked until the ADR's lifecycle, ownership, CSRF and cart-merge requirements are implemented and tested.

## Worker Previews vs Version URLs

Worker Previews provide stable named branch/PR URLs and unique deployment URLs. Version URLs use an uploaded version's configured resources and are NOT isolated PR environments. Do not use them as PR previews; disable or protect unused Version URLs. `astro preview` is a local built app check, not a cloud deployment. The staging build selects the Wrangler environment at build time; inspect its generated configuration and verify the installed adapter/Wrangler procedure before any deployment. Do not append `--env` blindly to generated build config. Use the pinned local Wrangler, not latest in CI. Separate staging Worker or named `env.staging`, with all non-inherited bindings/vars explicitly configured. Pin compatibility date and versions. The manual B08.2 procedure is proposed in [environment readiness](environment-readiness.md); it authorizes no operations.

The `previews` block defines preview variables and resource bindings; do not assume automatic D1/KV/R2 clones. The current generated Phase 0 configuration includes `SESSION` without an ID, so it needs an explicitly isolated KV namespace before remote smoke unless a separately verified configuration removes that binding. After Phase 1, dedicated preview-only shared D1/KV/R2 may serve compatible read/UI work only with proven namespace/workspace isolation; sharing the same resource ID shares the underlying data and is not physical per-PR isolation. Schema-changing/destructive/concurrent integration PRs require their own D1 (and separate mutable KV/R2 where needed), seed and cleanup manifest; fail closed if missing. Never automatically migrate shared preview DB for arbitrary branch schemas. When D1 is introduced, configure both `previews.d1_databases` and the separate preview migration configuration to the same intended resource; remote migration requires separate approval and checked IDs. Record resource IDs and ownership/TTL; deleting a Preview does not delete manually bound resources. Review quotas and retention/costs. No production service bindings in previews. Assets stay top-level per Cloudflare docs. Verify session binding inserted by Astro points to preview-safe KV.

### Resource and credential boundaries

| Resource | Required isolation and lifecycle |
| --- | --- |
| SESSION KV | Separate namespace IDs for preview, staging and public demo; per-PR namespaces when physical isolation is required. Verify generated binding and actual target. |
| D1 | Future separate databases per environment; schema-changing PRs get dedicated D1. Verify migration target and rollback/restore plan before separately approved migration. |
| R2 | Future separate buckets per environment; dedicated bucket for PRs requiring physical isolation. Prefixes alone do not isolate credentials or buckets. |
| Queues, Cron and email | Future non-production queues and DLQs must never target production consumers; previews cannot consume queues or receive scheduled invocations. Current mail is demo-only; no arbitrary recipients. |
| Secrets, service bindings and Access | Separate secrets and least-privilege tokens per environment. Service bindings reach deployed Workers, not sibling previews; never point them at production. Protect preview and staging hosts with Access and test both denial and authorized access. |

Inventory each actual binding, ID/name, owner, environment, retention/TTL, estimated costs, quota, cleanup owner and approval; include logs, assets and any additional resources introduced later. Resource names or application-level prefixes alone are not authorization boundaries. If provider permissions cannot exclude production, use a separate non-production account or Worker and require reviewed manual approval. Do not copy production secrets or grant broad permissions merely for convenience.

Future catalog caching may cover only deliberately public immutable base catalog responses with explicit invalidation. Do not cache workspace, account, auth, cart, checkout or admin content across users; keep personalized responses private/no-store. No catalog cache is implemented by this plan.

Illustrative configuration fragment, not deployable (placeholder IDs omitted until provisioning):

```jsonc
{
  "name": "vellora",
  "vars": { "APP_ENV": "production", "APP_MODE": "demo", "PAYMENTS_MODE": "sandbox", "EMAIL_MODE": "demo" },
  "previews": {
    "vars": { "APP_ENV": "preview", "APP_MODE": "demo", "PAYMENTS_MODE": "fake", "EMAIL_MODE": "demo" }
    // Explicit preview-only DB, SESSION and MEDIA bindings when introduced.
  },
  "env": {
    "staging": {
      "vars": { "APP_ENV": "staging", "APP_MODE": "demo", "PAYMENTS_MODE": "sandbox", "EMAIL_MODE": "demo" }
      // Explicit staging bindings and secrets.
    }
  }
}
```

Preview secrets configured in Previews Base or individually, never copied from production. Previews cannot consume Queues or receive Cron Triggers currently; use fake queue/outbox in previews and shared job functions tested in workerd; only an authenticated, non-production-only, scoped test route if needed (prefer local tests). No production queue publication. Real handlers run in staging/production separately. Service bindings target deployed Workers, not sibling previews; avoid for now. Protect previews with Cloudflare Access; preview `workers.dev` URLs are noindex, also send explicit X-Robots-Tag. Noindex is not authentication.

## GitHub Actions (single deploy owner)

Prefer GitHub Actions over concurrent Workers Builds deployment automation because quality, migration and approval gates are explicit. Do not enable both for same target. Workers Builds supports previews and PR comments if chosen in a later ADR. Only secret-free CI is configured locally and has not run on GitHub. The following deployment workflows are proposals, not existing or authorized automation:

- `ci.yml`: PR/main, no cloud secrets, pinned Node/Bun/actions, frozen install; commit range and PR title check, format/lint/typecheck, Vitest unit+Workers integration, build, Playwright/axe; upload reports on failure. No untrusted code with deployment tokens. Use read-only default permissions.
- `preview.yml`: trusted same-repository PR after checks for exact SHA, environment approval as required, stable `pr-N`, concurrency per PR; build, approved preview resource preparation/migration, deploy, verify health/environment, SSR/assets and safe browser smoke, post/update PR URL. No fork PR deployments by default; never use pull_request_target to checkout and execute untrusted PR code. Avoid shell interpolation of PR data. Scope token to preview resources as far as provider permits; if Worker-wide permissions cannot exclude production, require explicit approval and trusted reviewed deployment workflow, or use separate non-production account/Worker. Keep secrets out of build logs. Do not mark previews complete before binding verification. PR close trusted cleanup workflow deletes exact named preview and only manifest-owned disposable resources; shared resources never deleted. Periodic orphan review, serialized with deployment.
- `staging.yml`: approved main SHA, full checks, schema compatibility and verified target migration, build for staging, deploy, smoke and sandbox E2E; staging URL stable.
- `release.yml`: manual approval for same tested SHA, independent production secret/token, verify schema and backup/restore point, apply reviewed additive migrations, build for production, deploy, smoke and record Worker version/commit. GitHub protected environment approval if available on repository plan, otherwise manual controlled promotion. Keep public app demo guard and noindex unless changed deliberately. No deployment until owner authorizes pipeline configuration; after authorization routine CI may execute only that bounded policy.

Do not rebuild with drifting deps; use same SHA/lock/toolchain, verify environment-specific artifacts (not necessarily bit-identical). Branch protection requires CI, no force push, squash title Gitmoji. Record deployment status, links, SHA and version ID, report failures. No credentials in docs or agent prompts.

## Lifecycle and gates

Phase 0: local smoke and secret-free CI configuration; GitHub execution remains pending. After separate explicit approvals, perform the proposed minimal preview then staging smoke, including Access and noindex before exposure; no public deploy required. Phase 1: resource matrix, D1 migrations/seed + cross-environment isolation. Phase 2: preview auth/cookies and origin verification. Phases 3–7: preview each feature; staging sandbox integration once ready. Phase 8: stage real queues/cron/DLQ and a separately implemented, approved email allowlist. Phase 10: review, promotion, public demo smoke and rollback drill. Preview/staging deployment gates become routine only after authorization. Never defer all infrastructure work to release.

Rollback: record prior Worker version and test Wrangler rollback for code/config. It does NOT revert D1, KV, R2, Stripe or queues. Use expand/contract migrations, backup and restore plan, verify old code against new schema, pause/roll forward if incompatible. Never reset shared/public DB to fix a preview. Record incident and reconciliation tasks. No destructive operation without explicit approval.

## Official references
- https://developers.cloudflare.com/changelog/post/2026-09-22-worker-previews/
- https://developers.cloudflare.com/workers/previews/compare-workflows/
- https://developers.cloudflare.com/workers/previews/get-started/
- https://developers.cloudflare.com/workers/previews/configuration/
- https://developers.cloudflare.com/workers/previews/resources/
- https://developers.cloudflare.com/workers/previews/examples/
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- https://docs.astro.build/en/guides/integrations-guide/cloudflare/
- https://better-auth.com/docs/guides/dynamic-base-url
