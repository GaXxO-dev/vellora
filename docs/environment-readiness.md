# Environment readiness

Status: three isolated SESSION namespaces provisioned in the owner-confirmed
account. Deployments, Access changes, migrations and cleanup require separate
approval.

Current evidence: Preview and staging have approved D1 migrations and the
synthetic seed. Staging CI run `47297605540` passed deployment and authenticated
readiness smoke together. Direct administrative D1 and KV marker tests passed;
they did not verify deployed Preview runtime bindings or physical hardware
isolation. A recovery drill remains pending. The dated paragraphs below describe
earlier snapshots; see `progress.md` for the latest evidence.

Update 2026-12-02: the owner authorized a one-time initial public bootstrap
exception, and Preview `pr-1` was deployed from CI-passing commit
`2fee6fe6f4bb4deeb26a0adf0a9851fcbbec9721`. The owner subsequently applied
Worker-level Preview-only Access. Unauthenticated requests to both the stable
and unique Preview URLs redirected to Access; the owner confirmed authorized
access to both. This exception does not apply to future previews with auth,
customer data or business functionality. Staging and production remain
undeployed. See `progress.md` for remote smoke results and limitations.

Later on 2026-12-02, the updated protected Preview passed the owner's
authenticated smoke. The squash-merged main SHA passed CI and was deployed to
`vellora-staging` after the owner separately authorized temporary exposure.
Access now protects all staging traffic: unauthenticated denial was checked
and the owner confirmed authenticated access. B08.2 is complete for the
bootstrap, but no remote KV marker or concurrency isolation test was performed.
Production remains undeployed.

The owner configured the restricted `staging` GitHub environment and dedicated
credentials. Automated run `47079231815` deployed staging SHA
`708fcef7eae617c1059d7f209121fd1b576eefa7`, Worker version
`86d55d71-2859-42bb-a7e2-6e4871b43015`, but its smoke failed. After the owner
reported correcting the unsaved Service Auth policy, manual smoke run
`47092011528` passed all 25 checks against that existing version. A read-only
Cloudflare status check confirmed it served 100% of staging traffic.
`STAGING_DEPLOY_ENABLED` is now `true`; the separate manual smoke is not evidence
that the original deployment run passed end-to-end. Preview automation and
cleanup remain deferred, and production remains undeployed.

| Environment | Intended behavior | Current readiness |
| --- | --- | --- |
| Local / CI | Local workerd, fake payments, demo mail | Emulated KV; CI passed for the prior SHA |
| PR preview | Named Worker Preview, fake payments, demo mail | `pr-1` deployed and Access checked; later deployments require approval |
| Staging | Independent Worker and resources, sandbox payments, demo mail | Later CI run passed automated deployment and authenticated readiness smoke together |
| Public demo | Independent Worker and resources, sandbox payments, demo mail | Namespace verified; deployment not authorized |

`wrangler.jsonc` declares the three provider-verified remote IDs for `SESSION`.
The Astro adapter preserved them in the generated production, Preview and
staging artifacts. Local/test point at the Preview ID only as a local emulation
identifier; never use `--remote` or deploy those builds. Inspect generated
configuration and verify resources before any approved deployment. Do not treat
Version URLs as Worker Previews.

Explicit IDs prevent automatic KV creation for the current SESSION bindings,
not for future undeclared or ID-less resources. The validator covers SESSION and
modes, not every possible binding. Before every deployment, inspect all generated
bindings and extend validation and tests before introducing other resource types;
never deploy an ID-less auto-provisionable binding.

Production and staging snapshots and the non-secret target manifest are local
temporary files under `/tmp/opencode`, not deployable artifacts: relative paths
change when snapshots are moved. Account-scoped provider listing independently
verified namespace ownership and existence.

Before the first Preview, read-only Wrangler deployment listing reported both `vellora` and
`vellora-staging` absent. Cloudflare documents Preview creation without a
production deployment, but the per-Worker Access dashboard flow requires a
selectable Worker. Whether a narrowly scoped hostname Access application can
be created and enforced before either Worker exists must be verified by the
owner in the dashboard. Do not deploy until the exact pre-protection mechanism
is confirmed; if impossible, stop and request a separately approved minimal
exposure sequence. For this first bootstrap the owner explicitly approved the
temporary exposure described above. Never enable account-wide Access or affect
unrelated apps. The owner reported Workers Free and an existing workers.dev
subdomain; review Workers, KV, Access and observability quotas/costs for future
deployments.

After separate approval and all gates, rebuild the reviewed, CI-passing SHA
for production and validate its generated configuration before the proposed
Preview command:
`bun run wrangler preview --config dist/server/wrangler.json --name pr-1 --worker-name vellora --ignore-base-config`.
Wrangler 4.170.0 supports the flag to ignore dashboard Preview Base settings;
this secret-free bootstrap does not need Base secrets. Verify effective bindings
and secret behavior in the approved smoke rather than assuming this flag proves
isolation. For staging, rebuild with `CLOUDFLARE_ENV=staging bun run build`,
revalidate the generated staging artifact, then, only after separate approval:
`bun run wrangler deploy --config dist/server/wrangler.json`.
Do not pass `--env` to the generated staging configuration.

The adapter uses `imageService: "compile"`; the inspected local, staging and
production builds no longer generate an `IMAGES` binding. On-demand images use
the adapter's passthrough behavior until the catalog image pipeline is designed.
A Cloudflare Images API binding is not persistent image storage such as R2;
it does not itself require a separate staging storage resource.

Runtime bindings are validated against an explicit server-side schema. All
environments require demo mode and demo email; local, test and preview require
fake payments. Staging and production may use fake or sandbox payments. The
unfinished demo is noindex, including production; indexing requires a separate
release decision. Cloudflare Access is a remote prerequisite, not a local
control, and noindex is not authentication. Static asset headers must be
reviewed separately if assets bypass the Worker.

Before B08.2 deployment, agree on the exact reviewed SHA, account and resource ownership,
preview name, resource isolation, Access policy, noindex behavior, credentials,
cost and cleanup plan. Verify that trusted-only deployment CI has an approved
scope, uses no production resources, and that staging has separate bindings.
Then request separate approval for each intended preview, staging and cleanup
operation. Only the three approved SESSION namespaces have been provisioned.

## Historical proposed manual B08.2 procedure

This historical plan predates provisioning; statements about absent resources
and pending GitHub CI describe that earlier point in time. This is a review and
approval plan, not permission to run it. Values in angle
brackets are placeholders, not actual resource names or IDs. Stop on any
unexpected target, missing permission, cost, failure or isolation ambiguity;
record the blocker and seek approval rather than improvising. No remote command
is prescribed here: verify the installed Wrangler/adapter documentation and
generated configuration at execution time, then have the owner review the exact
commands and targets separately. Do not put credentials in the plan or logs.

1. **Agree on scope and evidence.** Record `<reviewed-sha>`, `<account-id>`,
   `<preview-name>`, `<preview-host>`, `<staging-worker>`, `<staging-host>`,
   operator, reviewer and planned test window. Confirm local checks for that
   SHA and obtain a successful secret-free GitHub CI run; neither local checks
   nor configuration prove a remote run. Approve an itemized cost/quota ceiling,
   retention deadline, cleanup owner and rollback plan. Obtain separate
   approval for each provisioning, configuration, deployment, smoke and cleanup
   action; no public demo deployment is included.
2. **Inventory and secure targets.** Prepare an ownership manifest containing
   every resource's exact ID/name, environment, binding, owner, TTL, estimated
   cost and cleanup disposition. Identify `<preview-session-kv-id>` and
   `<staging-session-kv-id>` as distinct namespaces, each distinct from any
   public demo namespace. No IDs are currently configured. D1, R2, queues and
   email are not needed for this minimal smoke; if introduced, stop and extend
   the manifest, isolation checks, cost estimate and approvals first. Preview
   and staging must never use production resources or secrets.
3. **Review permissions and protection.** Determine the minimum available
   Cloudflare account/Worker, KV and Access permissions for each approved
   operation; use separately scoped non-production credentials and a separate
   staging credential where supported. Verify exact provider permission scope:
   if it also reaches production, use a separate non-production account or
   Worker and explicit reviewed approval, not an assumed restriction. Arrange
   Access policies for the exact preview and staging hosts, authorized human
   testers and, only if needed, a narrowly scoped service identity for smoke.
   Verify unauthenticated denial and authorized access; noindex alone is not
   protection. Do not expose a URL until Access protection is confirmed.
4. **Prepare approved resources and configuration.** Only after provisioning
   approval, create the identified non-production KV namespaces and configure
   Access with the reviewed policy. Record actual IDs in the protected manifest
   and verify them against the provider account. Build the reviewed SHA for
   each intended environment locally, inspect the final generated Wrangler
   configuration, and confirm the preview and staging `SESSION` bindings match
   the corresponding distinct namespace IDs, with explicit vars and no
   production bindings or secrets. Preview must use fake payments; both use
   demo mail and demo mode. Resolve any missing generated binding or unsupported
   Access setup before continuing. Provisioning is not deployment approval.
5. **Preview deployment and smoke.** After separate preview deployment approval,
   deploy only `<reviewed-sha>` to the named `<preview-name>` using the reviewed
   generated configuration and pinned toolchain. Record actual preview and
   unique deployment URLs and version/SHA. Verify Access denial/allow, expected
    preview mode and bindings, SSR pages, assets, health and unknown API 404,
    and noindex headers including independently served assets. Test-only session
    smoke routes are disabled in remote builds; do not enable them remotely.
    Any direct KV isolation test with synthetic markers requires separate
    approval and an explicit cleanup plan.
6. **Staging deployment and smoke.** Only after separate staging approval,
   deploy the same reviewed SHA with the independently inspected staging
   configuration and namespace. Record Worker version, host and SHA. Repeat
   Access, mode, SSR/assets, health/404, noindex, session and isolation checks;
   verify preview and staging markers remain separate in both directions.
   This Phase 0 smoke does not prove guest identity, CSRF or business flows.
   Do not send mail, apply migrations, trigger live payments or test Stripe
   unless separately implemented, scoped and approved.
7. **Close and clean up.** Record results and failures, actual resource IDs,
   costs, owner, expiration and remaining risks in the designated progress
   record. After separate cleanup approval, manually identify the exact
   manifest-owned disposable Preview, KV namespaces and any other approved
   resources, verify no shared/staging/public target is selected, and remove
   only those approved for deletion. Preview deletion does not delete manually
   bound resources. Verify deletion and Access/credential cleanup separately;
   retain any approved staging resources with owner and review date. Never
   automate broad deletion or assume rollback removes data.

## Future data and cache boundaries

Under [ADR 0012](adr/0012-guest-identity.md), D1 will resolve opaque guest
credentials independently in SSR and Hono; the current Astro session smoke
does not authorize guests. Future preview and staging D1 databases, R2 buckets,
queues, secrets and webhook credentials require separate environment-specific
resources and permissions. A shared preview resource ID means shared data, not
automatic per-PR isolation. Future immutable public base catalog responses may
be cached only with an invalidation design; workspace and personalized
responses must never be shared across users. Catalog caching is not implemented.

The local predeployment validator requires three distinct explicit `SESSION`
IDs, including production, even when only Preview and staging are targeted.
The real IDs now satisfy that structural gate; other deployment gates remain.

## Proposed commands after individual approvals

These are a plan, not authorization. Confirm the installed Wrangler version,
exact target account and current provider documentation immediately before use.
Never put credentials in the commands, logs or manifest.

1. After separately approved resource provisioning, configure verified KV IDs
   for each environment in the source Wrangler configuration. On the reviewed
   SHA, run `bun install --frozen-lockfile`, `bun run check`, `bun run build`
   and `bun run test:e2e`. After a production build, preserve a read-only copy
   of `dist/server/wrangler.json` as `<production-config.json>` in a secure
   local location. After `CLOUDFLARE_ENV=staging bun run build`, similarly
   preserve `<staging-config.json>`. Use the generated snapshots only for
   comparison; moving them changes relative asset paths.
2. Prepare an independently reviewed JSON target manifest with
   `productionAccountId` and `stagingAccountId` containing the approved actual
   account IDs. Run `bun run scripts/validate-deployment.ts <production-config.json> <staging-config.json> <approved-targets.json>`.
   A successful result compares Worker names and account IDs against that
   manifest and checks modes and distinct SESSION namespace ID formats. It does
   not prove account ownership, namespace existence, Access, relative asset
   paths or deployment SHA. Independently inspect every other binding; before
   adding D1, R2, queues, services or additional KV bindings, extend the policy
   and tests rather than interpreting this SESSION-only check as full isolation.
3. After separate Preview deployment approval, rebuild production with
   `bun run build`, recheck its generated configuration against the approved
   snapshot, then use `bun run wrangler preview --config dist/server/wrangler.json --name <preview-name>`.
   Record its SHA and URL, then conduct the approved Access and HTTP smoke.
4. After separate staging deployment approval, run
   `CLOUDFLARE_ENV=staging bun run build`, compare the generated configuration
   with the approved staging snapshot, then use
   `bun run wrangler deploy --config dist/server/wrangler.json`. Do not add
   `--env` to the generated configuration. Run the approved staging smoke.
5. Cleanup is a separate approval: inspect current Wrangler help and the
   manifest, verify exact owned targets and execute only the separately
   reviewed deletion commands. Never delete shared or production resources.
## Binding types and generated configuration

`bun run cf:types` reads the source `wrangler.jsonc`, not the adapter's
generated Worker configuration. The source now declares `SESSION`; regenerated
source types include that binding. Wrangler also treats
`previews` as Preview configuration, not `env.preview`: in Wrangler 4.170.0
`wrangler types --env preview` fails because no named environment exists.
Consequently, its source-generated `APP_ENV` union does not cover Preview.

The application validates bindings with the server-only Zod schema in
`src/server/environment.ts`; use its inferred `AppEnvironment` type for the
validated modes. Astro owns its session binding, so application code does not
need to access `SESSION` directly. Do not manually edit generated declarations
or assert that a source-generated environment represents Preview.

After further binding configuration changes, regenerate types from the
actual reviewed source or generated Worker configuration for the intended
environment, inspect the output in isolation and confirm how Preview bindings
are represented before consuming them. The diagnostic command
`bun run wrangler types /tmp/opencode/vellora-generated-env.d.ts --config dist/server/wrangler.json --include-runtime false`
produced `SESSION: KVNamespace` and production variables from the locally
built artifact; it did not establish Preview types or remote isolation. Avoid
loading conflicting ambient generated declarations simultaneously. Continue
checking the source types with `bun run cf:types:check`.

## Observability and cost

Root, Preview and staging configuration enables persisted Workers Logs with
10% head sampling, disables invocation logs and traces, and requests query
string redaction. Head sampling can omit errors; these logs are not an audit
record. Application diagnostics emit only fixed event codes, never error
objects, request details, binding values or credentials. Verify the generated
settings and actual platform behavior before deployment.

Cloudflare's [observability pricing](https://developers.cloudflare.com/observability/pricing/)
effective December 2026 describes a seven-day default retention and shared
ingestion/storage allowances. Paid usage beyond the allowance can incur
charges, and the Free plan can stop ingestion when its limit is reached.
Review the account's current plan, retention, privacy settings and projected
cost before approving any remote deployment; no external logging service is
configured.
