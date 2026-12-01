# Deployment strategy — Cloudflare Workers

Accepted architecture, reviewed against official documentation 2026-12-01. No resources provisioned by this kit. Verify installed Wrangler and Astro adapter support before implementing; inspect generated configuration, including `previews` preservation and build output routing. If incompatible, stop, record evidence, and propose a separate non-production Wrangler environment fallback.

## Environments

| Environment | Trigger | State | Payments / mail |
|---|---|---|---|
| Local | bun run dev / local built preview | workerd emulated bindings, deterministic seed | fake / demo |
| CI | PR and main checks | disposable local fixtures | fake / demo |
| PR preview | approved trusted PR after CI | Worker Preview named pr-N, preview-only bindings | fake / demo |
| Staging | reviewed main revision | separate Worker `vellora-staging`, separate D1/KV/R2/queues/secrets | dedicated Stripe sandbox / allowlisted or demo |
| Production | explicit approved promotion of tested revision | Worker `vellora`, independent D1/KV/R2/queues/secrets | separate Stripe sandbox / demo |

`APP_ENV` identifies deployment context; `APP_MODE=demo` everywhere and `PAYMENTS_MODE=fake|sandbox` only, `EMAIL_MODE=demo|allowlisted` (public production always demo). Validate config at startup and fail closed on live Stripe credentials or unsafe mode. Never share credentials, Stripe webhook signing secrets, or writable resources with public production. Local and CI never access remote bindings. Use exact trusted origins and host-only cookies; preview/staging are noindex and Access-protected; no wildcard `*.workers.dev` trust. Better Auth baseURL and trustedOrigins must match actual preview host (or validated explicit allowlist); do not disable origin/CSRF checks. Stripe success/cancel URLs come from trusted config, not Host or client values. Use fake payment events in PR previews; staging has stable sandbox webhook URL with signature verification (Access policy must permit only the required webhook path without interactive login; keep other routes protected). Public production still sandbox only.

## Worker Previews vs Version URLs

Worker Previews introduced September 22, 2026: stable named branch/PR URLs and unique deployment URLs. `bunx wrangler preview --name pr-123` creates/updates preview after build; `bunx wrangler preview delete --name pr-123` removes it. Version URLs from `wrangler versions upload` use uploaded version's configured resources and are NOT isolated PR environments. Do not use as PR previews. Disable or protect unused Version URLs. `astro preview` is a local built app check, not a cloud deployment. `CLOUDFLARE_ENV=staging bun run build` selects Wrangler environment at build time with current Astro Cloudflare adapter; then `bunx wrangler deploy` uses generated configuration, subject to verification. Do not append `--env` blindly to a generated build config. Use verified installed local Wrangler via bunx, no latest in CI. Separate staging worker or named `env.staging`, with all non-inherited bindings/vars explicitly configured. Pin compatibility date and versions.

The `previews` block defines preview variables and resource bindings; do not assume production settings inherited or automatic D1/KV/R2 clones. Phase 0 previews can have no storage. After Phase 1, use dedicated preview-only shared D1/KV/R2 for compatible read/UI work, with per-PR namespaces/workspaces and explicit migration target. Schema-changing/destructive/concurrent integration PRs require their own D1 (and separate mutable KV/R2 where needed), seed and cleanup manifest; fail closed if missing. Never automatically migrate shared preview DB for arbitrary branch schemas. Configure both `previews.d1_databases` and `wrangler.preview-migrations.jsonc` to the same intended resource; run remote migration only after checking IDs. Provisioning/cleanup after approval via CI; record resource IDs and ownership/TTL; deleting Preview does not imply deleting manually bound resources. Review quotas and retention/costs. No production service bindings in previews. Assets stay top-level per Cloudflare docs. Verify session binding inserted by Astro points to preview-safe KV.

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

Prefer GitHub Actions over concurrent Workers Builds deployment automation because quality, migration and approval gates are explicit. Do not enable both for same target. Workers Builds supports previews and PR comments if chosen in a later ADR. Proposed workflows created in Phase 0:

- `ci.yml`: PR/main, no cloud secrets, pinned Node/Bun/actions, frozen install; commit range and PR title check, format/lint/typecheck, Vitest unit+Workers integration, build, Playwright/axe; upload reports on failure. No untrusted code with deployment tokens. Use read-only default permissions.
- `preview.yml`: trusted same-repository PR after checks for exact SHA, environment approval as required, stable `pr-N`, concurrency per PR; build, approved preview resource preparation/migration, deploy, verify health/environment, SSR/assets and safe browser smoke, post/update PR URL. No fork PR deployments by default; never use pull_request_target to checkout and execute untrusted PR code. Avoid shell interpolation of PR data. Scope token to preview resources as far as provider permits; if Worker-wide permissions cannot exclude production, require explicit approval and trusted reviewed deployment workflow, or use separate non-production account/Worker. Keep secrets out of build logs. Do not mark previews complete before binding verification. PR close trusted cleanup workflow deletes exact named preview and only manifest-owned disposable resources; shared resources never deleted. Periodic orphan review, serialized with deployment.
- `staging.yml`: approved main SHA, full checks, schema compatibility and verified target migration, build for staging, deploy, smoke and sandbox E2E; staging URL stable.
- `release.yml`: manual approval for same tested SHA, independent production secret/token, verify schema and backup/restore point, apply reviewed additive migrations, build for production, deploy, smoke and record Worker version/commit. GitHub protected environment approval if available on repository plan, otherwise manual controlled promotion. Keep public app demo guard and noindex unless changed deliberately. No deployment until owner authorizes pipeline configuration; after authorization routine CI may execute only that bounded policy.

Do not rebuild with drifting deps; use same SHA/lock/toolchain, verify environment-specific artifacts (not necessarily bit-identical). Branch protection requires CI, no force push, squash title Gitmoji. Record deployment status, links, SHA and version ID, report failures. No credentials in docs or agent prompts.

## Lifecycle and gates

Phase 0: local smoke + CI from day one, prepare workflow/config placeholders; after explicit approval deploy minimal preview (can precede public production), then minimal staging. No public deploy required. Phase 1: resource matrix, D1 migrations/seed + cross-environment isolation. Phase 2: preview auth/cookies/Access and noindex. Phases 3–7: preview each feature; staging sandbox integration once ready. Phase 8: stage real queues/cron/DLQ and email allowlist. Phase 10: review, promotion, public demo smoke and rollback drill. Preview/staging deployment gates become routine after authorization. Never defer all infrastructure work to release.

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
