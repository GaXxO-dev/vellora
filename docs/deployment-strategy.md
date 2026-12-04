# Deployment strategy — Cloudflare Workers

## Phase 1 D1 gate — readiness verified

Local/test use emulated D1 bindings. Staging, Preview and production have
separate owner-created databases and explicit source bindings. The staging
validator checks independently protected identifiers and manual migration
readiness evidence; the manual cross-environment path also applies the strict
generated-config allowlist to staging and production. Preview and staging have
the approved 0000–0005 migrations and synthetic seed; staging deployment and
authenticated readiness passed in CI run `47297605540`. This does not authorize
future deployments or migrations. `/api/readiness` is a sanitized, read-only
shallow check and does not prove complete schema or remote isolation.
Before future schema-dependent deployments or changes to remote bindings,
separately review a gate that verifies approved account, Worker, distinct environment database IDs,
migration target, application SHA and the exact migration hashes against
independently protected evidence. A build-produced flag alone is insufficient.

For future environment or schema changes, after separate owner approval,
inventory resources and costs; verify ownership and isolation; prepare
backup/restore and expand/contract compatibility; grant a
separate narrowly scoped migration credential without widening the staging
deploy token; review and apply the exact migrations to the verified target;
independently record and verify migration readiness; only then approve a
matching deployment and smoke. Dedicated databases are required for
schema-changing or concurrent Preview work. Missing or ambiguous evidence
  stops the operation. Worker rollback does not revert database state.

### Schema-changing PR policy

Until a separately reviewed automated gate covers schema compatibility and
independently protected evidence, this policy is a **manual release gate**, not
an automatic guarantee. A passing PR check does not authorize an automatic
deployment of schema-dependent code. Because successful pushes to `main` can
deploy staging, do not merge such a PR until staging is prepared and its
independent migration-readiness evidence matches the exact migrations. If that
cannot be established, leave the PR unmerged; do not change
`STAGING_DEPLOY_ENABLED` without specific owner approval.

1. Classify the entire diff, not just migration files. Treat database schema,
   migration history, queries, ORM models, seed assumptions and application
   code requiring a schema change as schema-sensitive. Uncertain classification
   is schema-sensitive.
2. Review migration SQL and immutable historical migrations, test clean
   migration and seed plus upgrade from the previous schema, and test old/new
   application compatibility. Use expand/contract; a Worker rollback does not
   roll back D1. Destructive or incompatible changes need a separately reviewed
   recovery and cutover plan.
3. Use a dedicated, non-production D1 database for each schema-changing or
   concurrently mutating Preview, with explicit account, binding IDs, owner,
   quota, retention, seed and cleanup manifest. Do not migrate the shared
   Preview or staging database for an arbitrary PR. If a dedicated environment
   cannot be safely prepared, skip remote Preview and document the limitation.
4. Before a remote migration or deploy, obtain the applicable explicit
   approval; independently verify the target, exact SQL hashes, application SHA,
   Access, least-privilege migration credential, backup and restoration plan.
   Record the migration outcome and independent readiness evidence before
   enabling deployment of the matching code. Never treat a successful build or
   an application-produced flag as proof of the remote database state.
5. The current staging validator compares a protected migration digest and
   account/database identifiers, but does not detect every schema-dependent
   application change, prove database contents, or independently bind all
   reviewed compatibility decisions to the application SHA. Reviewers must
   enforce these omissions manually until a tested replacement gate exists.
   On mismatch or ambiguous result, stop and inspect before retrying.

## Staging automation — active

The first controlled automated staging deployment succeeded, but its integrated
Access smoke failed. After the owner reported saving a previously unsaved
Service Auth policy, a separate manual smoke passed against the deployed
Worker. The original smoke failure's precise cause remains unconfirmed.
Activation is now `true`. These are separate pieces of evidence, not a
successful original end-to-end run. A later Phase 1 CI run `47297605540` passed
checks, staging deployment and authenticated smoke together. See `progress.md`
for run IDs and versions.

The current scope is staging automation only. Secret-free CI and manually
protected Worker Previews have operated successfully; automatic Preview
deployment and cleanup are deferred. Production remains undeployed.
`ci.yml` calls the reusable staging workflow after checks succeed for a push to
main only if repository variable `STAGING_DEPLOY_ENABLED` is exactly `true`.
It is currently `true` following owner approval and successful manual smoke.
GitHub expression comparisons are case-insensitive, so the build additionally
checks the value case-sensitively before checkout or any deployment work.

The reviewed, non-secret repository, owner, Worker names and exact staging
origin used by local deployment helpers are centralized in
`src/server/deployment-targets.ts`. These are trust anchors, not defaults that
may be overridden by workflow inputs: smoke credentials must never be sent to a
caller-selected origin. The protected `SMOKE_ORIGIN` environment variable must
match the reviewed origin exactly. When changing a target, review that file together
with provider settings, `wrangler.jsonc`, independent negative test fixtures,
protected environment variables and this documentation. The existing Preview
uses the `vellora` parent, also designated for future production; the separate
`vellora-preview` parent is only a proposal. Independently protected account and
SESSION IDs remain necessary; centralizing names does not prove artifact
provenance or resource ownership.

Preview and cleanup remain literal `if: false` scaffolds. Staging is a
reusable workflow, not a Preview automation. Its build job checks out the
same commit as the successful caller, builds without cloud credentials, checks
the configuration and uploads a bounded archive containing only `dist`.
The archive records source SHA and per-file hashes; the build job output carries
the archive SHA-256 and artifact ID. A separate staging-environment runner
downloads that exact artifact from the current run, verifies the digest,
manifest, paths and types before extraction, and validates the configuration
against protected account and SESSION identifiers. A separate runner performs
Access smoke. Hashes prove artifact integrity, not that malicious main code is
trustworthy: reviewed branch protection and trusted CI remain essential.
`src/server/deployment-policy.ts` contains pure checks only, not the workflow
authorization boundary.

### Credential decision and prerequisites

- Cloudflare documents an account-owned token with Workers **Editor scoped to
  the existing `vellora-staging` Worker** for deployment and its existing
  bindings; direct KV/D1/R2 permissions are not required merely to bind them.
  Zone Workers Routes Write is needed only for changes to routes or custom
  domains. The scoped token successfully deployed the existing Worker and
  uploaded assets in run `47079231815`. Never compensate for later failures
  with account-wide permissions or OAuth without a separate decision.
- Editor permits deploying the Worker, not only its Previews. Cloudflare's
  current role documentation does not establish a Preview-only role. Since the
  Preview parent `vellora` is also the future production Worker, no automated
  Preview or cleanup credential is approved. A dedicated `vellora-preview`
  parent is a proposal only; creating it, migrating Previews and changing
  Access require separate approval. Preview creation and deletion permissions
  on that parent must be tested separately; do not assume Editor can delete.
- The repository is public; the owner configured the `staging` GitHub
  environment, and its restriction to `main` was verified. GitHub documents
  environment secrets, branch restrictions and
  required reviewers for public repositories on current plans, including Free.
  The account's actual GitHub plan was not exposed by the read-only API.
  One owner cannot satisfy a second-person rule with self-approval disabled.
  Environment existence alone is not protection: precreate and verify it,
  require reviewers where possible and limit branches.

### Staging trust and operations

1. A local reusable workflow shares the CI event and SHA and is gated by
   `needs: checks`; PRs never invoke it. GitHub-hosted semantic validation does
   not substitute for a first controlled real run.
2. Node 26.13.1, Bun 1.3.13, Wrangler 4.170.0 and Actions are pinned. The
   deployment runner verifies the pinned package, lockfile and Bun configuration hashes, installs in a
   separate tooling directory without cloud credentials and uses no artifact
   scripts. Any change to `package.json`, `bun.lock` or `bunfig.toml` needs a separately
   reviewed workflow hash update. The hashes are in the same revision and are
   not an independent authorization boundary. Protect workflow files, lockfile,
   validation code and target configuration from unreviewed main changes.
3. Staging executions share a concurrency group without cancelling an active
   deployment. Immediately before deploy the runner rejects a SHA different
   from current main. It checks again after deploy; this cannot make GitHub and
   Cloudflare atomic. If main advanced, inspect staging and rerun successful CI
   for current main. Pending runs can be superseded by GitHub concurrency.
4. The Worker version and source SHA are recorded in the job summary. An
   ambiguous deployment, missing version or failed smoke is a failure, not a
   rollback. Inspect the Worker version before retrying; rollback does not
   revert data. Never disable Access or delete shared resources as recovery.
5. Access smoke does not follow redirects and is limited to the exact reviewed
   staging origin. Its manual run passed against the deployed Worker. The Worker
   may receive the service token headers; header stripping by Access has not
   been verified. Treat reviewed staging code as part of the credential trust
   boundary and use a dedicated, short-lived, narrowly scoped token. Never send
   this credential to Preview code.

### Owner setup after separate approval

The owner configured GitHub environment `staging`, restricted deployment
branches to `main`, and configured dedicated credentials. Keep that restriction
and configure reviewers if available. Set environment secrets `CLOUDFLARE_API_TOKEN`,
`CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET`. Set environment variables
`CLOUDFLARE_ACCOUNT_ID`, `STAGING_SESSION_ID`, `PREVIEW_SESSION_ID`,
`PRODUCTION_SESSION_ID`, `ACCESS_TEAM_HOST`, and `SMOKE_ORIGIN`; verify the
three namespace IDs against the owner-approved existing resources. Missing or
incorrect values fail closed. Keep secrets environment-scoped, not repository
secrets; remove any same-named repository or organization secrets to prevent
fallback if an environment secret is missing. GitHub's reusable-workflow documentation requires the caller to pass
secret names, while the called job's environment value takes precedence. Two staging environment jobs may
each require approval when reviewers are enabled. The environment is not
created automatically as a security setup.

For Service Auth, in Zero Trust open **Access controls → Service credentials →
Service Tokens → Create Service Token**. After separate approval, create a
short-lived dedicated token, then edit only the relevant Worker Access
application and add a **Service Auth** policy including that specific token.
Keep existing human Allow policies; never add a bypass or account-wide policy.
Store the displayed Client ID and one-time Client Secret directly as protected
environment secrets, not in logs, shell history or the repository. Test denial
without credentials and success with the service token, rotate on exposure and
revoke it when no longer needed. The owner reported saving the staging Service
Auth policy after the failed automated smoke; the later manual smoke succeeded.

### Activation checklist and recovery

1. Review and merge changes only with explicit owner approval, after the
   secret-free PR CI succeeds. Protect `main` and workflow/tooling changes.
2. Before resuming a paused gate, verify the restricted `staging` GitHub
   environment, its six variables and three environment secrets as
   listed above, absence of same-named repository/organization secrets, and
   branch restrictions and reviewer behavior. Do not copy secret values into
   logs or chat. Review the Access-header exposure risk and approve the
   dedicated token's scope and rotation.
3. If paused, set the repository variable to the exact lowercase `true` only
   after owner approval. A successful new push to `main` then runs CI followed by
   staging; environment protection may prompt separately for deploy and smoke.
4. Confirm the summary records the intended SHA and Worker version and that
   Access smoke succeeds. On permission failure record the failed
   operation and stop; never widen scope automatically.
5. On deployment or smoke failure, inspect the Worker and its recorded version
   first. A failed smoke does not roll back. After fixing the cause, rerun failed
   jobs only for a workflow whose main CI checks succeeded for the current main
   SHA, or use a newly checked main commit. The pre-deployment SHA gate rejects
   old runs. If main changed during deployment, inspect staging and deploy the
   latest CI-passing main SHA after approval.

### Smoke-only investigation

The original failed job `144159660026` in run `47079231815` is a leaf job.
GitHub documents that a specific job rerun also reruns dependent jobs, not
successful prerequisites. However, the separately approved job-specific
rerun of this reusable workflow produced attempt 2 with the caller `staging`
job skipped while `STAGING_DEPLOY_ENABLED=false`. The smoke did not run and no
new deploy occurred. Do not rely on that rerun to exercise smoke while the
gate is disabled, and do not enable the gate or rerun deploy as a workaround.

The improved smoke uses fixed check identifiers and failure categories, optional
bounded HTTP statuses and boolean validity only. It never logs URLs, headers,
cookies, bodies, credentials or raw exception messages. The manual
`.github/workflows/staging-smoke.yml` runs only on a trusted `main`
`workflow_dispatch` and uses the protected `staging` environment, pinned Bun
and actions, and the same `vellora-staging` concurrency group as deployment.
It uses only `SMOKE_ORIGIN`, `ACCESS_TEAM_HOST`, `CF_ACCESS_CLIENT_ID` and
`CF_ACCESS_CLIENT_SECRET`, never a deployment API token. The smoke script
requires the exact reviewed staging origin; the dispatch accepts no target
input. The environment's branch restriction must remain configured because a
workflow file on an untrusted branch could otherwise be altered.

After review, merge and separate owner approval, run:

```sh
gh workflow run staging-smoke.yml --repo GaXxO-dev/vellora --ref main
```

Inspect the resulting run and structured diagnostics without sharing secrets.
This tests the **currently deployed application**, which is not necessarily the
commit containing the smoke script. Record the deployed Worker version
separately. This workflow does not build, deploy or roll back, and it does not
depend on `STAGING_DEPLOY_ENABLED`. Shared concurrency does not cancel an active
run; GitHub may replace an existing pending run in the group. The workflow has
passed in approved run `47092011528`. Future dispatches remain subject to the
project's approval and protection policies.

Activation requires reviewed implementation and CI, a protected environment,
scoped credentials, Access Service Auth, owner approval, and an agreed rollback
plan. The initial deployment and later manual smoke were verified separately.
Keep Preview disabled until the
dedicated parent and its Access/permission boundaries are separately approved.
For failure, stop runs, revoke credentials if needed, inspect the exact Worker
version and re-deploy an approved revision; rollback never reverts data. Never
delete shared resources or disable Access as recovery.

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

The `previews` block defines preview variables and resource bindings; do not assume automatic D1/KV/R2 clones. Distinct SESSION namespaces and D1 databases were provisioned for Preview and staging. Direct administrative marker tests showed D1 and KV data separation between those environments; they did not verify deployed Preview runtime bindings or physical hardware isolation. Shared Preview resources may serve compatible read/UI work only with appropriate namespace/workspace isolation; sharing the same resource ID shares the underlying data and is not physical per-PR isolation. Schema-changing/destructive/concurrent integration PRs require their own D1 (and separate mutable KV/R2 where needed), seed and cleanup manifest; fail closed if missing. Never automatically migrate shared preview DB for arbitrary branch schemas. Both `previews.d1_databases` and the separate preview migration configuration specify the Preview D1; future remote migrations require separate approval and checked IDs. Record resource IDs and ownership/TTL; deleting a Preview does not delete manually bound resources. Review quotas and retention/costs. No production service bindings in previews. Assets stay top-level per Cloudflare docs. Verify session binding inserted by Astro points to preview-safe KV.

### Resource and credential boundaries

| Resource | Required isolation and lifecycle |
| --- | --- |
| SESSION KV | Separate namespace IDs for preview, staging and public demo; per-PR namespaces when physical isolation is required. Verify generated binding and actual target. |
| D1 | Separate databases exist per environment; schema-changing PRs require dedicated D1. Verify migration target and rollback/restore plan before separately approved migration. |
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

Prefer GitHub Actions over concurrent Workers Builds deployment automation because quality, migration and approval gates are explicit. Do not enable both for the same target. Secret-free CI has run on GitHub. Staging deployment and manual smoke were remotely verified separately; Preview automation and release automation remain deferred:

- `ci.yml`: PR/main, no cloud secrets, pinned Node/Bun/actions, frozen install; commit range and PR title check, format/lint/typecheck, Vitest unit+Workers integration, build, Playwright/axe; upload reports on failure. No untrusted code with deployment tokens. Use read-only default permissions.
- `preview.yml`: trusted same-repository PR after checks for exact SHA, environment approval as required, stable `pr-N`, concurrency per PR; build, approved preview resource preparation/migration, deploy, verify health/environment, SSR/assets and safe browser smoke, post/update PR URL. No fork PR deployments by default; never use pull_request_target to checkout and execute untrusted PR code. Avoid shell interpolation of PR data. Scope token to preview resources as far as provider permits; if Worker-wide permissions cannot exclude production, require explicit approval and trusted reviewed deployment workflow, or use separate non-production account/Worker. Keep secrets out of build logs. Do not mark previews complete before binding verification. PR close trusted cleanup workflow deletes exact named preview and only manifest-owned disposable resources; shared resources never deleted. Periodic orphan review, serialized with deployment.
- `staging.yml`: approved main SHA, full checks, schema compatibility and verified target migration, build for staging, deploy, smoke and sandbox E2E; staging URL stable.
- `release.yml`: manual approval for same tested SHA, independent production secret/token, verify schema and backup/restore point, apply reviewed additive migrations, build for production, deploy, smoke and record Worker version/commit. GitHub protected environment approval if available on repository plan, otherwise manual controlled promotion. Keep public app demo guard and noindex unless changed deliberately. No deployment until owner authorizes pipeline configuration; after authorization routine CI may execute only that bounded policy.

Do not rebuild with drifting deps; use same SHA/lock/toolchain, verify environment-specific artifacts (not necessarily bit-identical). Branch protection requires CI, no force push, squash title Gitmoji. Record deployment status, links, SHA and version ID, report failures. No credentials in docs or agent prompts.

## Lifecycle and gates

Phase 0 is complete: CI, protected Preview and staging bootstrap are verified; a later Phase 1 staging deployment and authenticated smoke also passed together. Phase 1 is complete: Preview and staging migrations/seed, direct D1/KV data-isolation tests and the three agreed D05 Preview runtime evidence requirements passed, with owner-reported authenticated checks and the provenance limitations recorded in `progress.md`. Schema-changing PR policy remains a follow-up. Phase 2: preview auth/cookies and origin verification, only after owner prioritization. Phases 3–7: preview each feature; staging sandbox integration once ready. Phase 8: stage real queues/cron/DLQ and a separately implemented, approved email allowlist. Phase 10: review, promotion, public demo smoke and rollback drill. Preview/staging deployment gates become routine only after authorization. Never defer all infrastructure work to release.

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
