# Progress

## Session handoff — 2026-12-04, Preview runtime verification

- Start with `git status --short --branch` and preserve every modified and
  untracked file. The owner approved creating the current
  `feat/preview-runtime-verification` branch from `origin/main`, at
  `dddcfca48e1fa9693e58426d4b9bac4bad8a07bb`. Nothing is staged. The local
  `main` branch is older; do not assume the current branch is `main`.
  The earlier `feat/phase-1-data-foundation` branch remains intact.
- The `.opencode/skills/cloudflare-workers/SKILL.md` and `docs/progress.md`
  changes predate this work; review them and obtain the owner's explicit
  approval before including either in a commit. Never discard, overwrite,
  stash or silently commit existing work. Additional uncommitted changes
  implement and test the Preview KV probe and reconcile operations docs; see
  `git status` for the authoritative list. No commit or push is authorized.
- Phase 1 D01–D04 are locally complete; D05 remains open. Preview and staging
  D1 have migrations 0000–0005 and synthetic `catalog-v1`; staging deployment
  and authenticated readiness smoke passed in CI run `47297605540`. Approved
  direct administrative D1 and KV marker isolation tests passed and exact
  marker cleanup was verified subject to KV eventual consistency. These tests
  do not prove physical hardware isolation or deployed Preview runtime bindings.
  Production D1 was last reported empty; do not touch production.
- The owner agreed D05 needs all three: effective Preview `DB` and `SESSION`
  binding evidence; authenticated Preview D1 readiness plus unauthenticated
  Access denial; and a synthetic KV read from the deployed Preview Worker.
  `docs/preview-runtime-verification.md` contains the candidate and constraints.
  The currently deployed Preview `pr-1`, deployment
  `86e612e7-4f1e-420d-a19e-8aafa821ff51`, reported the expected Preview KV
  namespace but no D1 binding; it predates the readiness route. A future
  deployment requires its own effective-binding evidence.
- The candidate probe requires an explicitly enabled build, Preview runtime,
  fresh build-time UUIDv4 and expiry within one hour. It reads only the
  corresponding synthetic key and returns a bounded status. Build-time UUID
  syntax validation does not prove freshness: generate a new ID per remote
  attempt and verify absence in both namespaces. A second static security
  review confirmed that a fresh ID mitigates stale-marker confusion; it did not
  run tests or establish the full diff. External Access, credential/secret
  inheritance and effective bindings are not yet independently proven for a
  new deployment.
- Latest local checks: `bun run check` passed 106 unit, 26 Workers and six
  commit checks; `bun run test:e2e` passed 18 tests, including local opted-in
  runtime behavior and HTTP 404 after expiry. `git diff --check` passed.
  The exact one-hour build boundary and remote runtime remain unverified. CI
  is configured to exercise the test but has not run for these uncommitted
  changes. A future time-limited artifact will be separately built; verify its
  exact source, settings, binding IDs and hash rather than treating source CI as
  evidence of that exact artifact.
- Approved read-only Preview preflight observed one Preview and two deployments
  for `pr-1` against documented Free limits of 100 each. Both then-current
  URLs returned unauthenticated 302 redirects to a `cloudflareaccess.com`
  domain without following redirects; the exact Access team/policy,
  authenticated behavior and future URLs are unverified. The then-latest
  Preview secret-summary read reported zero `secret_text` bindings, not proof
  about Preview Base or future inheritance. Wrangler may inherit existing
  deployment secrets despite `--ignore-base-config`. Cloudflare can
  automatically delete old Previews/deployments at limits: recheck counts and
  stop before any operation that could trigger deletion.
- Next: review the complete diff and propose precise safe commit group(s),
  explicitly identifying the two pre-existing changed files and requesting
  approval before including either. Ask separately before staging/commit, push,
  merge, deployments, remote Cloudflare mutations, variable or credential
  changes, or any restoration/deletion. `STAGING_DEPLOY_ENABLED=true` must not
  change without approval; a successful push to `main` can trigger staging.
  Do not send staging Access credentials to Preview. Cloudflare Free only; no
  paid resources or upgrades. Never reveal credentials or tokens.
- After D05, discuss and prioritize all remaining work with the owner before
  starting Phase 2, including schema-changing PR policy, remote branch protection,
  GitHub Actions Node warnings, and the recovery drill before public release.
  Keep remote runtime/KV/Access and recovery evidence distinct and do not claim
  unperformed checks.

## D05 — approved verification branch

- After owner approval and confirming the committed trees matched, created and
  switched to `feat/preview-runtime-verification` from `origin/main` at
  `dddcfca48e1fa9693e58426d4b9bac4bad8a07bb`. The earlier
  `feat/phase-1-data-foundation` branch was not deleted or rewritten.
- Existing modified and untracked files remain in the working tree, unstaged.
  The prior `.opencode/skills/cloudflare-workers/SKILL.md` change is preserved;
  no commit, push or deployment was performed. Any inclusion of the pre-existing
  skill or progress changes in a commit still requires the owner's approval.

## D05 — approved main fetch

- With separate owner approval, ran `git fetch origin main`. The fetched main
  SHA is `dddcfca48e1fa9693e58426d4b9bac4bad8a07bb`, matching the local
  `origin/main` ref and the current branch's committed tree. Their histories
  diverge due to the squash merge: `git rev-list --left-right --count
  FETCH_HEAD...HEAD` reports one fetched-main commit and two branch commits.
  The local `main` branch was not changed.
- No branch switch, staging, commit, push, deployment or remote Cloudflare
  operation occurred. Existing working-tree changes remain unstaged. Any new
  branch or Git mutation beyond the approved fetch needs owner approval.

## D05 — local CI and Git provenance review

- The current CI runs the updated `bun run test:e2e`, which locally builds and
  exercises an opted-in Preview KV probe. This is a workflow configuration
  finding, not evidence that CI has run for the uncommitted changes. A later
  remote test requires a new marker and short-lived build; the exact resulting
  artifact is not the one tested by CI and requires separate source, settings,
  binding and hash verification before approval and upload.
- The local `main` ref remains at `02e60727739fa8fcbe69a9f0d86972c8cdb0c119`.
  The locally recorded `origin/main` ref points to the PR #7 squash commit
  `dddcfca48e1fa9693e58426d4b9bac4bad8a07bb`, and its committed tree matches
  current HEAD. These local refs were not refreshed and do not establish the
  current remote state. The working branch retains pre-squash history; plan
  any new branch, commit and PR against the actual remote state only after
  explicit approval. The existing skill and progress changes remain uncommitted.
- No remote action, branch switch, commit, push, deployment or staging-variable
  change occurred.

## D05 — approved Preview headroom and unauthenticated Access checks

- With separate owner approval, read the Cloudflare Preview and deployment
  lists for Worker `vellora`: the API reported one Preview in total and two
  deployments for `pr-1`, with pagination totals matching the returned counts.
  Cloudflare currently documents Free limits of 100 Previews per Worker and
  100 deployments per Preview. This is a point-in-time observation; verify
  headroom again immediately before any separately approved deployment.
- The Preview and latest-deployment metadata identified the previously recorded
  stable and deployment `workers.dev` hostnames. Unauthenticated GET requests
  to those exact origins returned HTTP 302 to a `cloudflareaccess.com` domain;
  redirects were not followed and no credentials were sent. The exact Access
  team, policy and authenticated behavior were not independently verified, nor
  were future deployment URLs.
- No remote mutation, deployment, variable or credential change, commit or push
  occurred. Future deployment approval and other preflight gates remain pending.

## D05 — approved Preview deployment metadata read

- With separate owner approval, used a read-only Cloudflare API request for the
  latest deployment of Preview `pr-1` under Worker `vellora`, filtering the
  response to non-secret binding types and allowlisted IDs. Deployment
  `86e612e7-4f1e-420d-a19e-8aafa821ff51` reported SESSION as KV namespace
  `0ac91137993547ab9bc0fb39b577ce13`; the returned environment contained no
  `DB` binding. This is the older Preview, not evidence about a future
  deployment. No credential, secret value or raw provider response was shown.
- The first local inspection attempt used an incorrect credential-file path and
  made no request; the corrected attempt succeeded without changing credentials.
  Access coverage, Preview Base and secret inheritance, deployment headroom and
  current runtime isolation remain unverified. No remote mutation, deployment,
  commit or push occurred.

## D05 — approved Preview secret-summary read

- With separate owner approval, Wrangler 4.170.0 queried the latest deployment
  of Preview `pr-1` on Worker `vellora` using `preview secret list --json`.
  The response contained zero `secret_text` bindings; output was filtered and
  no secret values were shown. This does not establish Preview Base contents,
  other binding types, effective resource IDs, Access coverage, deployment
  counts or future inheritance behavior. It is not evidence that a different
  deployment or Preview is secret-free.
- No remote mutation, deployment, credential or variable change, commit or
  push was performed. Other Preview preflight checks remain pending.

## D05 — read-only Preview inventory preparation

- Local inspection of Wrangler 4.170.0 identified the command
  `wrangler preview secret list` for the latest Preview deployment. Its handler
  reads Preview deployment metadata and emits secret summaries. This has not
  been executed remotely in this work and does not by itself establish Preview
  Base configuration, effective resource IDs, Access coverage or deployment
  count. Any inspection must avoid secret values and distinguish missing
  permissions from an empty list.
- The read-only deployment API identified earlier may expose deployment `env`,
  but its account-specific behavior and safe output filtering remain unverified.
  No remote action, deployment, commit or push occurred.

## D05 — expired-artifact HTTP verification

- The follow-up security review confirmed the per-build UUID mitigates stale
  marker confusion when operators generate a fresh UUID for each remote
  attempt. It continued to flag unverified Access, binding and secret boundaries
  and requested HTTP-level expiry coverage.
- Added an opted-in, short-lived build and local workerd HTTP test. After its
  embedded expiry, the probe returned 404; the separate active-build test still
  verifies 200 with a marker and 503 without one. `bun run check` passed with
  106 unit and 26 Workers tests; `bun run test:e2e` passed all 18 tests. The
  first check stopped on formatting and passed after correction. The security
  review was static and did not independently run these commands or inspect the
  full Git diff.
- The exact one-hour build boundary and remote runtime behavior remain
  unverified. Fresh remote marker generation and absence checks, artifact
  provenance, Access, effective bindings and secret inheritance remain
  prerequisites. No remote action, deployment, commit or push occurred.

## D05 — independent review and marker correction

- An independent read-only security review found that reusing a fixed marker
  could produce a false positive, and identified unverified Access, binding and
  credential boundaries. The probe now requires a UUIDv4 fixed at build time;
  its synthetic key and value include that UUID. Each test build generates a
  fresh UUID, and workerd tests reject an earlier run's key or value. A remote
  attempt must independently generate a fresh UUID and check both namespaces
  before writing; syntax validation alone cannot prove freshness.
- Added build-gate tests rejecting absent, malformed, expired or overlong
  expiry and missing or malformed IDs. `bun run check` passed with 106 unit
  tests, 26 Workers tests and six commit checks. `bun run test:e2e` passed all
  17 tests after the marker change. The deployed-artifact HTTP response after
  expiry is not yet tested end to end; function tests cover expiry, including
  expiry during a KV read.
- The reviewer did not establish the exact Git diff in its environment or
  independently execute tests. External Access coverage, effective bindings,
  potential inherited Preview secrets and deployed artifact provenance remain
  prerequisites, not established guarantees. A follow-up review was requested.
  No remote action, deployment, commit or push occurred.

## D05 — local probe retirement and Preview API review

- The opted-in Preview KV probe now requires a compile-time absolute expiry no
  more than one hour after build time. It returns 404 after that expiry,
  including if expiry occurs during the KV read; it remains disabled in staging,
  production and normal builds. This limits active exposure without deleting
  resources or requiring another deployment, but does not erase code or old
  deployment URLs. Separately approved marker cleanup or expiry is still needed.
- `bun run check` passed with 105 unit tests and 26 Workers tests; `bun run
  test:e2e` passed all 17 tests, including the opted-in build against local
  workerd. An opted-in build without an expiry failed as intended. The first
  check exposed a test mock type error; the fixture was corrected and the
  subsequent check passed.
- Local inspection of Wrangler 4.170.0 identified a read-only Preview
  deployment API path and that the implementation consumes its `env`; actual
  API response content, permissions and effective binding completeness are not
  verified. Wrangler may inherit existing Preview deployment secrets: ignoring
  Base configuration does not establish that no secrets are inherited. See
  `preview-runtime-verification.md`. Verify these independently without
  revealing values before proposing deployment.
- The code and procedure have been reviewed locally, not by an independent
  security reviewer. No remote action, deployment, commit or push occurred.

## D05 — automated local Preview probe verification

- Extended `bun run test:e2e` to build the opted-in probe in a run-owned
  temporary directory, seed only an emulated local KV namespace and exercise
  built workerd instances. The Preview runtime returns the expected 200 for
  the synthetic marker and 503 for a missing marker; staging and production
  return 404 even with the probe compiled in. The ordinary production build
  continues to deny the route. The generated configuration's production KV ID
  is an emulation identifier in this test: all operations use `--local`.
- `bun run check` passed with 105 unit tests, 25 Workers tests and six commit
  checks; `bun run test:e2e` passed all 17 tests. The E2E command also rebuilt
  the normal production artifact. No remote action or Git operation occurred.
- Cloudflare documents automatic deletion of the oldest Preview or deployment
  when the corresponding limit is reached. Confirm headroom and stop before
  any deployment that could trigger automatic deletion. See
  `preview-runtime-verification.md`. Independent security review, effective
  Preview binding inspection, artifact provenance, Access and probe retirement
  remain pending.

## D05 — local Preview runtime probe candidate

- Added a build-opt-in, Preview-only Hono KV probe and workerd tests. The probe
  reads one fixed synthetic key and returns only a bounded status; it is not
  identity, authentication or an authorization mechanism. External Preview
  Access and an independently verified effective SESSION binding remain
  prerequisites. A normal build leaves the probe disabled.
- `bun run check` passed: 105 unit tests, 25 Workers tests and six commit
  checks, plus formatting, lint, Astro Check, schema and generated type checks.
  `bun run build` and `bun run test:e2e` passed; the latter ran 16 browser tests
  including normal production-build probe denial.
- An explicitly opted-in local build was exercised against local workerd and an
  isolated synthetic KV fixture: Preview returned 200 with the expected status,
  while production and staging runtime settings returned 404. The fixture
  remains under `/tmp/opencode/vellora-preview-probe-73m_gg62`. This was a
  manual local verification, not yet an automated regression in CI. The normal
  E2E run rebuilt `dist` without the opt-in.
- The first local attempt failed with invalid Preview payment settings; the
  next exposed that an `import.meta.env` flag compiled to false despite the
  requested opt-in. The flag was changed to an explicit Vite-defined constant,
  after which the local workerd verification passed. A formatting check also
  failed before formatting was corrected and the final check passed.
- Independent security review, automated coverage of the opted-in build,
  Preview effective binding inspection, approved source/artifact provenance,
  Access and probe retirement strategy remain unresolved. No remote operation,
  deployment, commit or push was performed during this work.

## Documentation reconciliation — Phase 1

- Updated `docs/d1-operations.md`, `docs/deployment-strategy.md`,
  `docs/environment-readiness.md` and `docs/05-implementation-roadmap.md` to reflect the recorded Preview/staging
  migrations, staging deployment and integrated smoke, and direct administrative
  D1/KV marker tests. Historical entries remain as snapshots. D05 closure,
  Preview runtime bindings, schema-changing PR policy and a recovery drill remain
  pending; the scope of any further remote action requires separate approval.
- The owner agreed that D05 Preview verification should include effective
  deployed binding evidence, a real Preview D1 readiness query and a Preview
  runtime KV read. `docs/preview-runtime-verification.md` records the proposed
  safety boundaries and unresolved execution details; it authorizes no remote
  actions or Git operations.

## D05 — approved remote KV data-isolation test

- After owner approval, confirmed that the account's Preview SESSION namespace
  `0ac91137993547ab9bc0fb39b577ce13` and staging SESSION namespace
  `8ce7351712fa4e81a5280d3a0f5f5cc6` existed and matched `wrangler.jsonc`.
  Wrangler 4.170.0 rejected `kv namespace list --json`; the list command without
  that unsupported option succeeded. Initial exact-key reads returned 404 and
  prefix listings showed neither newly generated synthetic key in either target.
- Wrote a Preview marker with a one-hour TTL. The namespace listing showed the
  key, but its immediate value read returned 404; the test stopped because of
  this ambiguity. After the owner authorized the prudent continuation, a later
  read returned the exact expected Preview value. Wrote the staging marker with
  a one-hour TTL and verified its exact value. Namespace prefix listings showed
  only the respective marker in each namespace.
- Deleted only the two exact test keys. Subsequent administrative prefix
  listings returned no matching keys in either namespace. KV is eventually
  consistent: these listings do not establish immediate removal of cached
  values in every location. The initial 404 is compatible with cached absence
  but its cause was not independently established.
- This test demonstrates separation through the administrative KV path at the
  time tested, not physical hardware isolation or the effective bindings of
  deployed Workers. Runtime Preview isolation and the D1 recovery drill remain
  pending. No production mutation, resource deletion, deployment, credential
  or variable change, commit or push was performed. Account-wide quota usage was
  not independently verified.

## D05 — approved remote D1 data-isolation test

- After explicit owner approval, verified the configured account and the names
  and IDs of `vellora-preview-db` (`ac12de0b-52f2-4715-bc48-0a58a2094d4b`)
  and `vellora-staging-db` (`4ef78b07-91b6-4b66-8ed3-1e08633c6aec`) using
  Wrangler 4.170.0. Both synthetic marker IDs were absent from both databases.
  The owner reported no other Cloudflare usage that day or other active services;
  account-wide quota usage was not independently verified. Recent usage reported
  for the two target databases was low.
- Inserted the synthetic expired workspace marker
  `a1f10000-0000-4000-8000-000000000001` in Preview and confirmed that staging
  did not see it. Inserted
  `a1f10000-0000-4000-8000-000000000002` in staging and independently verified
  that each database contained only its own marker with the expected fields.
  Each exact-field cleanup deleted one row; final reads confirmed both marker IDs
  absent from both databases. The SQL result metadata reported 23 rows read and
  eight rows written across the marker operations, including indexed writes.
- This establishes data separation through direct administrative D1 access at
  the time of the test; it does not prove physical hardware isolation or the
  effective binding of a deployed Preview Worker. Remote Preview runtime
  isolation, KV marker isolation and a recovery drill remain pending. No
  production operation, deployment, credential or variable change, commit or
  push was performed.

## Session handoff — 2026-12-04

Historical snapshot: the direct D1 and KV marker tests have since been
performed; see the newer D05 entries above. Other unverified runtime and
recovery limitations below remain applicable.

- PR #7 is merged, but the current local branch remains
  `feat/phase-1-data-foundation` at
  `e0d89a0a02746de811db67c9b66acda78ac4e925`. The corresponding squash
  commit on `main` is `dddcfca48e1fa9693e58426d4b9bac4bad8a07bb`;
  their committed trees matched when compared. Do not assume the local branch
  has moved to `main`.
- Preserve the uncommitted changes in `docs/progress.md` and
  `.opencode/skills/cloudflare-workers/SKILL.md`. The latter replaces an
  absolute remote-mutation prohibition with explicit owner approval for each
  Cloudflare operation and scope. No commit, push, branch switch, stash or
  cleanup is authorized by this handoff.
- The next candidate is an explicitly scoped remote D1 isolation test using
  synthetic markers and narrowly targeted cleanup in Preview and staging.
  This test has **not** been run or specifically approved. Propose its exact
  targets, writes, reads, cleanup, failure handling and Free-plan cost impact;
  obtain owner approval before any remote mutation. Never touch production.
- The authenticated staging readiness smoke proves a real query to the
  configured staging D1, not physical cross-environment isolation. Remote
  Preview runtime isolation, remote KV marker isolation and a restore drill
  remain unverified. A full restore drill is deferred until before public
  release. The protected migration digest is a manual readiness attestation,
  not proof of the current D1 state; invalidate it after restore, drift or
  target changes.
- Preserve `STAGING_DEPLOY_ENABLED=true` unless the owner explicitly approves
  changing it. A new successful push to `main` can trigger staging deployment.
  The owner uses Cloudflare Free and does not approve paid upgrades or services.

## D05 — staging deployment and readiness smoke

- The owner approved the six non-secret D1 target/readiness variables in the
  protected `staging` GitHub Environment and the subsequent PR merge and
  staging deployment. The existing main-only branch policy and existing
  environment secrets were checked; `STAGING_DEPLOY_ENABLED` was not changed.
- PR #7 was squash-merged as `dddcfca48e1fa9693e58426d4b9bac4bad8a07bb`.
  The merged tree matched the reviewed PR head. CI run
  `47297605540` passed checks, staging build, deployment and authenticated
  Access smoke in the same execution. The smoke verified unauthenticated
  readiness denial, authenticated readiness success and both test-only D1
  routes returning 404.
- A read-only Cloudflare status check confirmed staging Worker version
  `3ea934f6-41b3-4a13-8c52-748914cc054e` serving 100% of traffic. Version
  bindings independently show `DB` targeting staging D1
  `4ef78b07-91b6-4b66-8ed3-1e08633c6aec` and the existing staging SESSION.
  Production D1 still reports zero tables and zero write queries. This does
  not verify remote Preview runtime isolation, remote KV isolation or recovery.
- GitHub warned that pinned checkout and setup-node actions target deprecated
  Node.js 20 and are being forced onto Node.js 24. Review action updates in a
  separate change; the run itself passed.

## D05 — approved staging migration and seed

- After the owner's explicit approval, rechecked the approved account, PR #7
  CI-passing SHA `e0d89a0a02746de811db67c9b66acda78ac4e925`, migration digest
  `c440e00e562a44b40f5d244fc7a2b9e1b73da2d93d19333ef842cd14f5c5833b`
  and staging database ID `4ef78b07-91b6-4b66-8ed3-1e08633c6aec`.
  The empty staging database returned Time Travel bookmark
  `00000002-00000000-00005137-38619cda58ba81d4b14b5ddcc853e4ba`.
- Applied only migrations 0000–0005 and the synthetic `catalog-v1` seed to
  staging. Wrangler reported no pending migrations, all six names were recorded,
  `PRAGMA foreign_key_check` returned no rows, and 86 schema objects and their
  SQL matched Preview. The stored template's actual UTF-8 bytes verified as
  33,985 bytes and SHA-256
  `407784a8f770d602ddb8ca8d4258145860458419b9de33780f19c3dfe4f9f326`.
  Post-seed bookmark: `00000002-00000016-00005137-37b0d0f39cf753068546b926cc81b2c1`.
- The existing staging Worker still serves version
  `0b32c4df-5ff0-46a8-b163-224e8a10c390` and has no D1 binding. Production
  D1 still reports zero tables and zero write queries. No deployment, restore,
  protected-variable modification, PR merge or remote isolation smoke occurred.
  Bookmarks are not evidence of a completed restore drill.

## D05 — approved Preview migration and seed

- PR #7 CI run `47296320441` passed for
  `e0d89a0a02746de811db67c9b66acda78ac4e925`; the staging job was skipped.
  Following the owner's explicit conditional approval, the configured account
  and Preview D1 ID `ac12de0b-52f2-4715-bc48-0a58a2094d4b` were independently
  rechecked. Before migration, D1 reported zero tables and Time Travel returned
  bookmark `00000001-00000000-00005137-eabce03989d63908aeba5e62a198d47c`.
- Applied only migrations 0000–0005 to the Preview database; Wrangler reported
  success, the migration list reported none pending, and read-only inspection
  showed the six migration names and expected schema objects. Applied the
  deterministic `catalog-v1` seed once. A separate read verified version 1,
  33,985 UTF-8 bytes and SHA-256
  `407784a8f770d602ddb8ca8d4258145860458419b9de33780f19c3dfe4f9f326`
  by hashing the actual stored content, not only the stored hash field.
- Staging and production D1 were independently checked and still reported zero
  tables and zero write queries. No Worker deployment, remote isolation smoke,
  staging migration or seed, production mutation, restore, merge or protected
  variable change was performed. Time Travel restoration remains separately
  authorized and destructive; availability of a bookmark is not a restore drill.

## PR #7 — integrate current main

- Integrated main commit `e3ceb3329f82c281b66a141050aa2ad6ff6d016c` into the
  Phase 1 branch. Resolved documentation history, API import aliases and
  Workers Vitest configuration while preserving D1 test migrations.
- Local verification: `bun run check` passed 105 unit tests, 22 Workers tests
  and six commit checks. Production and staging builds, `bun run test:e2e`
  (16 tests), actionlint 1.7.7 and `git diff --cached --check` passed.
  No remote migration, seed or Worker deployment was performed.

## D05 — local preparation and PR verification

- Staging validation now checks explicit D1 targets against protected account
  and resource IDs and requires independently configured migration digest,
  readiness account and readiness database ID in deploy mode. The Preview
  migration configuration must match the approved Preview ID. The build mode
  requires no protected variables. A local staging build and synthetic deploy
  manifest passed validation; this does not verify protected GitHub values or
  remote migration state.
- Added a sanitized read-only readiness endpoint and extended the Access smoke,
  including denial/404 checks for the D1 test route. The endpoint verifies table
  names and the hash of the actual bounded template content; it is not a full
  schema audit or evidence of remote isolation.
- Security review found that the legacy manual cross-environment validator did
  not enforce a complete generated-config allowlist. The manual command now
  also applies the strict validator to both staging and production; a final
  read-only security review found no concrete blockers. Migration readiness values are independently
  bound to account and database; owners must invalidate them after restore or
  destination changes. See `d1-operations.md`.
- Verification: `bun run check` passed 99 unit and 22 Workers tests, plus
  six commit checks. `bun run test:e2e` passed 16 tests; the staging build,
  local build-mode validation and a synthetic deploy-mode validation passed.
  No remote migration, seed, deployment, commit, push or PR was performed.
- Follow-up security review prompted production denial for `/api/readiness`,
  SQL-side payload size bounds and payload-version validation, plus Access smoke
  coverage of both Astro and API D1 test routes. `bun run check` then passed
  103 unit and 22 Workers tests and six commit checks. The readiness probe requires external
  Access protection in non-production and is not complete schema verification.
- Final local verification on 2026-12-04: clean isolated frozen Bun install,
  `bun run check` (103 unit, 22 Workers and six commit checks), production and
  staging builds, `bun run test:e2e` (16 tests), actionlint 1.7.7 and
  `git diff --check` passed. A fresh isolated local D1 applied migrations
  twice and the exported seed SQL twice; the recorded template size and hash
  matched. Synthetic staging and manual deployment manifests passed; missing,
  wrong and crossed readiness values were rejected. These checks do not prove
  remote migration, readiness, runtime isolation or deployment.

## D05 — owner-provisioned resources and local bindings

- The owner created `vellora-preview-db`, `vellora-staging-db` and
  `vellora-production-db`. Read-only account-scoped `wrangler d1 list` and
  individual `d1 info` checks confirmed their names and distinct IDs, zero
  reported tables and zero write queries. The production database remains
  unseeded and unmigrated. No remote migration, seed or deployment was performed.
- `wrangler.jsonc` now configures explicit `DB` bindings for production,
  Preview and staging; `wrangler.preview-migrations.jsonc` matches the Preview
  ID. Local/test retain their distinct emulated IDs and remote bindings remain
  disabled. Types were regenerated with `bun run cf:types`.
- The generated staging build contains the expected staging and Preview D1
  IDs. `bun run check` passed (96 unit and 21 Workers tests, six commit
  checks); staging build and `bun run test:e2e` passed (16 tests).
  Production and test generated bindings were checked by E2E.
- At this point in the history existing deployment validators still rejected D1.
  Subsequent local guard work is recorded above. The previous section describes
  the pre-provisioning inventory, not the current resource state.

## D05 — partial local readiness and read-only preflight

- The authenticated Wrangler account matches the configured account. A read-only
  D1 inventory listed seven existing databases, none of the three intended
  Vellora D1 names. The current account plan and effective quota were not
  confirmed. No databases were created, reused, migrated or seeded remotely.
- A read-only status check found staging version
  `0b32c4df-5ff0-46a8-b163-224e8a10c390` serving 100% of traffic, newer than
  the previously recorded version. Its version metadata lists SESSION but no
  D1 binding. The production Worker has no deployments. No deployment was
  performed during this work.
- Added a standalone SHA-256 migration history digest and comparison helper.
  The versioned digest encodes sorted SQL filenames and exact file bytes with
  length prefixes; `bun run scripts/migration-digest.ts` currently prints
  `c440e00e562a44b40f5d244fc7a2b9e1b73da2d93d19333ef842cd14f5c5833b`.
  This identifies local files, not the state of a remote database. It is not
  yet connected to the deployment gate. Security review identified that
  enabling it unconditionally would block the existing D1-free staging path;
  D1 target validation and protected evidence must be implemented together
  before schema-dependent deployment is permitted.
- Verification in this work: clean isolated `bun install --frozen-lockfile`;
  fresh isolated local migrations 0000–0005 and repeated migration; isolated
  test seed twice; `bun run cf:types:check`; `bun run check` (96 unit tests,
  21 Workers tests and six commit checks); a separate `bun run test:workers`
  (21 tests); production and staging builds; `bun run test:e2e` (16 tests);
  and `git diff --check` passed. `actionlint` was not available.
- D05 remains incomplete: remote provisioning and independent ID verification,
  D1 binding and target validation, the protected migration gate, production-safe
  readiness smoke, remote migration/seed procedures and isolation verification
  are pending. No commit, push or PR was made.

## Phase 1 — local implementation in progress

- Migration `0005_protect_catalog_integrity.sql` was generated as a new custom
  migration and applied locally; 0000–0005 must not be edited after application.
  Workerd reproduced a legacy invalid key, a NUL-containing key, a BLOB key and
  a multi-row category cycle. The migration rejects incompatible existing keys
  and cycles without rewriting rows, and adds guards for non-text/NUL keys and
  insert-created cycles. Isolated workerd upgrade checks cover each key column
  with NUL and BLOB values, the legacy cycle, rollback, repair and retry.
  Post-upgrade tests cover insert/update key rejection and atomic two- and
  three-node cycle rejection, including a valid forward-reference tree.
- Critical review identified the BLOB bypass in the initial candidate; it was
  corrected **before** 0005 was applied. A second review identified masked
  upgrade fixtures; they were separated, including independent malformed syntax
  fixtures for each table, before the final test run. The first
  reproduction test failed because its collection fixture omitted a required
  description; correcting the fixture made the workerd reproduction pass.
- `bun run db:migrate:local`, `bun run db:seed:local` and their sequential
  repetition passed; the second migration had nothing to apply and the seed
  retained the recorded hash. `bun run check` passed 93 unit and 21 Workers
  tests plus six commit checks; `bun run build` and `bun run test:e2e` passed
  (16 tests, fresh D1 applying all six migrations). An independent local
  Wrangler fixture applied 0000–0004, inserted a NUL-containing product key,
  and confirmed that 0005 failed its CHECK without altering the row, recording
  the migration or leaving guard objects. After repair, application and
  repetition passed. The fixture used `/tmp/opencode/vellora-wrangler-upgrade-3nu337r1`.
  A large/deep hierarchy scan benchmark has not been run; this is an operational
  limitation, not evidence of remote migration readiness. The final read-only
  review found no additional concrete SQL blocker. D01–D04 are complete for
  their local foundation scope; D05 remote remains separately gated.
- `git diff --check` passed. The previously available
  `/tmp/opencode/bin/actionlint` was absent after the machine restart, so
  actionlint was not rerun in this follow-up. The already modified staging
  workflow was not changed further; the earlier successful actionlint run is
  recorded below.

- Follow-up local verification: in a disposable copy with its own `.wrangler`
  state, the unchanged local migration and seed scripts were run sequentially.
  A temporary read-only Astro route in that copy observed the exact seeded
  `catalog-v1` hash through `env.DB` on `bun run dev`, both before and after a
  restart. This proves the configured local persistence path in that copy, not
  access to the developer's existing database or an unmodified public route.
  The first copied-server launch exited because the copy included an `.astro`
  lock naming an already running server; `--ignore-lock` allowed the isolated
  server to start without stopping the other process. This does not establish
  the cause of the earlier unrecorded attempt. The temporary server was stopped;
  its copy remains under `/tmp/opencode/vellora-dev-proof-1796306742`.
- The previous critical review identified prospective gaps requiring workerd
  reproduction and a **new** migration: multi-row category inserts may form
  cycles; SQL key guards may allow embedded NULs; migration 0003 does not check
  pre-existing invalid keys. These are addressed by the subsequent 0005 work
  and tests above.
  Template validation now applies the
  normalized 32-bit stock and dimension limits. Added seed preservation,
  invalid seed, missing repository context and legacy integer upgrade coverage.
  These context checks are not authorization.
- Verification in this follow-up: local migration and seed each ran twice
  sequentially; `bun run check` passed 93 unit and 17 Workers tests plus six
  commit checks; `bun run build`, `bun run test:e2e` (16 tests),
  `/tmp/opencode/bin/actionlint .github/workflows/staging.yml` and
  `git diff --check` passed. Two intermediate `bun run check` attempts failed
  because the new upgrade fixture shared migrated D1 state within its test file;
  the fixture was corrected and the final check passed.

- Branch `feat/phase-1-data-foundation` was created from clean local `main`.
- D01–D04 are **complete locally**. Local/test D1
  bindings, generated types, schema, migrations, an immutable versioned catalog
  snapshot and a scoped product repository exist. A built-workerd test now
  proves that Astro and Hono read the same test D1 snapshot after Wrangler
  migration and workerd seed, with separate test persistence. The ordinary local
  Astro dev persistence path was subsequently checked in an isolated copy;
  review findings and remaining limitations are recorded above.
- Stable Drizzle ORM 0.45.4 and Kit 0.31.11 are pinned. A clean frozen Bun
  installation succeeded; no lifecycle trust was added. Kit emitted flat SQL
  and `meta` snapshots. The first attempted migration failed because a CHECK
  contained a parameter; the failed, unapplied generation was replaced, and the
  corrected migrations applied locally. Later custom trigger SQL was added as
  separate migrations. Never modify a successfully applied migration.
- The deterministic `catalog-v1` template has 40 products, 80 variants and
  seven categories. Its UTF-8 snapshot measured 33,985 bytes; SHA-256
  `407784a8f770d602ddb8ca8d4258145860458419b9de33780f19c3dfe4f9f326`.
  Local seed was run twice with the same result. Template triggers are
  application safeguards, not protection against a database administrator.
- D05 remote remains **pending**: no D1 resources, migration credentials,
  remote migrations, isolation smoke, deploy, push, merge or commit were
  authorized or performed. Existing staging and manual validators reject D1
  bindings; no schema-dependent non-test route has been introduced.
- Local verification: clean isolated `bun install --frozen-lockfile`,
  `bun run db:generate`, `bun run db:check`, repeat `bun run db:migrate:local`,
  repeat `bun run db:seed:local`, `bun run cf:types:check`, `bun run check`
  (90 unit tests, 8 Workers tests and 6 commit checks), `bun run build`,
  `bun run test:e2e` (14 tests), `/tmp/opencode/bin/actionlint
  .github/workflows/staging.yml` and `git diff --check` passed. The first
  aggregate check found formatting differences in generated Drizzle metadata;
  that metadata is now excluded from formatting rather than rewritten.
- Running local migration and seed concurrently once produced `SQLITE_BUSY`
  during seed startup. A subsequent sequential seed passed with the same hash.
  Serialize local operations against the same persistence directory; concurrent
  local process safety has not been established.
- Review identified missing end-to-end entrypoint and negative-constraint
  coverage. Cyclic category updates now have a custom SQL trigger, the
  provisional image is a local project-authored SVG, and additional D1
  constraint tests were added. Security review confirmed that a structurally
  constructed workspace context is not authorization. A later custom migration
  validates SKU and slug syntax. Migration 0004 validates canonical UUIDs and
  integer upper bounds, aborting without rewriting incompatible existing rows.
- Follow-up local verification: `bun run check` passed 92 unit and 17 Workers
  tests plus six commit checks. `bun run test:e2e` passed 16 tests, including
  Astro/Hono D1 read access, production smoke-route denial and a test build
  running with a non-test environment. E2E migration and seed use an exclusive
  temporary directory rather than the development D1 persistence; two sequential
  runs independently applied all five migrations. Parallel full E2E runs still
  share build output paths and have not been verified.
  The Astro adapter has `remoteBindings: false` explicitly. Remote D1
  target/readiness validation remains a separately approved D05 task.
- An earlier attempt to add a parallel `astro dev` E2E server exited before readiness;
  its precise cause was not established. The experimental server was removed,
  and the built-Worker E2E suite passed again. The ordinary local development
  server's end-to-end D1 persistence was subsequently checked as described above.

## Phase 0 follow-up — source aliases and target inventory

- PRD P13; roadmap B02/B06/B08 maintenance, not a new product capability.
  Inventoried executable source, scripts, workflows and tests for project
  URLs and deployment identifiers. Runtime trust anchors were already
  centralized in `src/server/deployment-targets.ts`; the smoke test now reuses
  the reviewed origin while retaining an independent exact-value assertion.
  Workflow authorization literals and Wrangler provider configuration remain
  independent security/configuration boundaries; tests check workflow guards
  against the reviewed repository. Synthetic negative fixtures and historical
  evidence remain independent. No cloud configuration was changed.
- Added `@/*` to `tsconfig.json`, enabled the installed Vite resolver in both
  standalone Vitest configs, and migrated cross-directory application imports
  plus representative unit and workerd tests. Same-directory imports and
  standalone scripts remain relative; CSS and other tool runtimes have not
  been verified for aliases. Browser code still imports server types only.
  The shared Astro layout also imports the global stylesheet through `@/`;
  this does not establish alias resolution inside CSS files.
  Astro documents tsconfig aliases at
  https://docs.astro.build/en/guides/imports/#aliases; Vite documents its
  resolver at https://vite.dev/config/shared-options.html#resolve-tsconfigpaths.
- Verification: `bun run check` passed (91 unit tests, 2 Workers tests, 6
  commit checks, format, lint, Astro Check and generated types); the first
  attempt stopped on formatting in two tests, corrected before the passing
  run. `bun run build` passed. `bun run test:e2e` passed all 14 tests; expected
  invalid-configuration diagnostic logs occurred in the fail-closed test.
  These local checks do not verify remote workflow execution or resources.
- A read-only reviewer found no actionable regression in the inspected files,
  but could not access the Git diff in its environment, so this is not a full
  independent diff review. Workflow drift tests inspect text, not the semantic
  effectiveness of GitHub job guards; retain independent workflow review.
- Next: review the diff and retain normal approval gates; Phase 1 planning
  remains the next roadmap phase. No commit, push or deployment was made.

## Phase 0 — complete

Phase 0 bootstrap is complete. Protected staging automation is operational,
with deployment and smoke verified as **separate** pieces of evidence:

- Automated CI run [47079231815](https://github.com/GaXxO-dev/vellora/actions/runs/47079231815)
  deployed `vellora-staging` from `708fcef7eae617c1059d7f209121fd1b576eefa7`,
  version `86d55d71-2859-42bb-a7e2-6e4871b43015`. Its original smoke job
  failed; the original attempt did not succeed end-to-end.
- After the owner reported saving the missing Access Service Auth policy,
  manual smoke run [47092011528](https://github.com/GaXxO-dev/vellora/actions/runs/47092011528)
  passed all 25 structured checks against the existing staging Worker. Its
  smoke script came from `e3296dab36d7241a655e06bf6296b11717c7273e`, not the
  deployed Worker SHA. A separately authorized read-only Wrangler status check
  confirmed the version above serving 100% of staging traffic.
- Main CI run [47091790728](https://github.com/GaXxO-dev/vellora/actions/runs/47091790728)
  passed for `e3296dab36d7241a655e06bf6296b11717c7273e` with staging deployment
  skipped. After the successful manual smoke, `STAGING_DEPLOY_ENABLED` was
  restored to `true`; no deployment was triggered by that change.

Automatic Preview deployment and cleanup remain deferred, and production has
not been deployed. The corrected Service Auth policy is owner-reported; the
original smoke failure's precise cause was not recorded. Remote KV marker
isolation remains untested. At that historical point, Phase 1 implementation had
not started; current Phase 1 status is recorded above.

## First automated staging deployment — smoke investigation

- CI run `47077714667` passed checks and build but failed before deploy because
  the pinned download action extracted the artifact inside a named directory.
  PR #3 corrected the path handling; no Worker version was deployed in that run.
- CI run `47079231815` deployed `vellora-staging` from
  `708fcef7eae617c1059d7f209121fd1b576eefa7`, Worker version
  `86d55d71-2859-42bb-a7e2-6e4871b43015`. Checks, build, artifact verification,
  staging target validation, freshness checks and Wrangler deployment passed.
  The Access smoke job failed with the generic message `Access or remote smoke
  failed`; it did not identify an assertion or HTTP status. No rollback occurred.
- The owner subsequently reported that the staging Service Auth policy had not
  been saved before the smoke and has now been saved. This is a plausible cause,
  not proof that the smoke failed at Access authentication. The repository
  activation variable was set back to `false`; no additional deployment has
  been performed.
- A separately approved rerun of only job `144159660026` produced attempt 2 of
  run `47079231815`. GitHub skipped the reusable caller `staging` while the gate
  was `false`; no smoke ran and no deployment was repeated. A different
  smoke-only execution method needs separate review and approval.
- A manual, main-restricted staging-only smoke workflow was prepared for review
  with no deployment token or resource modification steps. It checks the
  currently deployed Worker, not necessarily the smoke script's source
  revision. Local `bun run check` passed 89 unit tests, 2 Workers tests and
  6 commit checks; actionlint 1.7.7 and `git diff --check` passed. Its later
  approved remote execution is recorded above.
- Safe diagnostics were added locally with predefined check and failure codes,
  bounded HTTP status fields and no raw response or exception data. Local
  verification passed `bun run check` (87 unit tests, 2 Workers and 6 commit
  checks), `bun run build`, `bun run test:e2e` (14 tests), and `git diff --check`.
  This does not constitute a successful remote smoke.
- Service-token authentication events are non-identity events. Cloudflare's
  current documentation directs those to GraphQL analytics rather than the
  dashboard's identity authentication viewer; suitable access has not been
  established here. Access logs need not contain malformed headers or unknown
  Client IDs, so missing events alone cannot rule out an authentication issue.

## Deployment automation preparation and bootstrap task snapshot

Staging-only reusable automation is active; automatic Preview and cleanup
remain hard disabled. The repository activation variable is `true`.
The workflow builds the CI-passed main SHA without cloud credentials, verifies
the bounded artifact and protected target on a separate runner, checks current
main and deploys to staging, then runs Access smoke on another runner. Reviewed
trust anchors are in `src/server/deployment-targets.ts`. The legacy validator
is retained for manual production/Preview checks; the workflow calls the new
staging-specific validator.

During the original local preparation, no cloud resources, credentials, Access
policies or GitHub environments were created. Since then, the owner configured
the staging environment and dedicated credentials, and the controlled remote
run above deployed successfully but failed smoke. See `deployment-strategy.md`
for prerequisites, token-header risk, version recording and recovery.
Local verification: `bun run check` passed 67 unit tests, 2 Workers tests and
6 commit checks; `bun run build`, the staging build, `bun run test:e2e` (14
tests), `git diff --check` and actionlint 1.7.7 passed. A locally generated
staging archive was packed, verified, extracted and validated using synthetic
deployment-side target inputs; this does not verify protected GitHub variables
or remote token permissions.

B08.2 Preview and staging deployment, smoke and Access verification are
complete for the Phase 0 bootstrap. Remote KV data-isolation tests remain
unperformed and are not implied by this status. The following table records the
earlier local bootstrap snapshot; subsequent remote verification is above and
in the B08.2 history below.

| Task | Status | Evidence / remaining work |
| --- | --- | --- |
| B01 | Complete | Bun 1.3.13, Node 26.13.1, OpenCode 2.4.3; see ADR 0011 for selected versions and prerelease exceptions. |
| B02 | Complete | Bun exact installs, empty lifecycle trust list and strict TypeScript configured. Clean frozen installation passed in an isolated temporary directory; checks passed. |
| B03 | Complete locally | The built Worker uses the official adapter; Astro Session works independently across requests. Cookie interoperability is proven, not direct Astro Session access from Hono. Remote SESSION isolation remains a B08.2 prerequisite. |
| B04 | Complete locally | Hono health, echo, JSON 404 and cookie interoperability passed local workerd tests. Astro middleware does not automatically wrap Hono; shared identity remains future Phase 2 work. |
| B05 | Complete | Two Spanish SSR pages, ClientRouter, interactive Starwind accordion and typed RPC; four Playwright tests passed against built workerd, including repeat navigation and keyboard. |
| B06 | Complete locally | Eight unit, two Workers and four Playwright tests passed; secret-free CI is configured but has not run on GitHub. |
| B07 | Complete locally | `bun run test:commits` passed six cases; the existing executable hook was enabled locally and accepted a valid subject and rejected an invalid one. CI integration is unverified remotely. |
| B08.1 | Complete locally | Environment schema, noindex, private caching and separate test artifact verified. Local, staging and production builds were inspected. SESSION namespace IDs, Access and remote isolation remain B08.2 prerequisites; GitHub CI has not run. |
| B08.2 | Complete | Preview and staging deployed, smoke-tested and protected by Access. Remote KV marker isolation tests were not performed. |

## B08.2 Preview update and staging — 2026-12-02

- Added dynamic `X-Content-Type-Options: nosniff` without replacing the Astro
  response. Local `bun run check`, `bun run build`, `bun run test:e2e` (14
  tests), and `git diff --check` passed. PR head
  `757795d561994738f944a7666082afb32b0d1464` passed CI runs 46879242522 and
  46879299641. The protected `pr-1` Preview was updated from that SHA; unique
  deployment URL prefix `86e612e7`. Unauthenticated requests to stable and
  unique URLs redirected to Access. The owner confirmed authenticated SSR,
  navigation, accordion, RPC and response-header smoke.
- PR #1 was squash merged as `87f0196f3a19755a0d6920d94881004a63339205`;
  main CI run 46880299578 passed. The owner explicitly approved temporary
  public exposure of the secret-free staging bootstrap until Access could be
  applied. Built staging from the clean main SHA and validated production and
  staging generated configurations against the approved target manifest.
- Deployed `vellora-staging`, Worker version
  `c469a961-dbe9-4314-8899-ac9aa48a5785`. Wrangler reported the intended
  staging SESSION binding, `APP_ENV=staging`, demo mode, sandbox payments,
  demo email and assets. Account-scoped KV listing independently confirmed
  namespace existence and distinct IDs; it did not test remote KV isolation.
- Before Access, remote HTTP smoke passed SSR, assets, health, echo RPC, JSON
  and HTML 404s, noindex, nosniff, private/no-store dynamic caching, immutable
  asset caching and disabled test-only session routes. Browser smoke passed
  navigation, Starwind accordion and RPC. The owner applied Worker-level
  Access to all staging traffic; an unauthenticated request redirected to
  Access, and the owner confirmed authenticated access and browser smoke.
- No production Worker deployment, storage provisioning, token creation or
  deployment automation occurred. Preview resources remain in place.

## B08.2 provisioning — 2026-12-02

- The owner explicitly confirmed the sole Wrangler account (ID ending `fddb6`)
  for Vellora. Wrangler 4.170.0 listed one unrelated existing KV namespace.
  Created only `vellora-preview-sessions`, `vellora-staging-sessions`, and
  `vellora-production-sessions`; a subsequent account-scoped list confirmed
  all three names and distinct IDs. IDs are in `wrangler.jsonc`; no values were
  written to the namespaces. No existing resource was changed or reused.
- Source and generated artifacts explicitly bind these IDs. Local/test builds
  use the preview ID as an emulation identifier and local workerd only; never
  deploy local/test builds or use remote bindings for these environments.
  Source types were regenerated; Preview is not a named Wrangler environment.
- Production and staging generated configurations were checked against an
  account and resource target manifest in `/tmp/opencode/vellora-approved-targets.json`.
  Account-scoped remote listing separately confirmed existence and ownership.
- `bun run cf:types:check`, `bun run build`, `CLOUDFLARE_ENV=staging bun run
  build`, the deployment validator, `bun run check` (47 unit tests, 2 Workers
  tests and 6 commit checks), and `bun run test:e2e` (14 tests) passed. The
  first check failed formatting; it was corrected and the check passed.
- PR #1 remains open on `feat/phase-0-bootstrap`, at
  `2d7b4e08158558b663fc44fd45a850fb4afb6c04`; CI run 46867860311 passed
  for that SHA. These binding changes are not committed and require review,
  commit, push and a new successful CI run before any deployment.
- Read-only deployment listings returned Cloudflare code 10007 for both
  `vellora` and `vellora-staging`: neither Worker currently exists. The
  workers.dev subdomain and account plan were not established by the available
  read-only Wrangler checks. No Worker, Access application, token or deployment
  was created. See `environment-readiness.md` for the exposure blocker.

## B08.2 first Preview — 2026-12-02

- Deployed the explicitly approved `pr-1` Worker Preview from clean commit
  `2fee6fe6f4bb4deeb26a0adf0a9851fcbbec9721`, after GitHub CI run 46876604687
  succeeded. Wrangler created the previously absent `vellora` parent Worker
  metadata and uploaded Preview assets. No production or staging deployment
  was made; `wrangler deployments list --name vellora --json` returned `[]`.
- The stable Preview and unique deployment URLs both returned HTTP 200 before
  Access, with the unique URL using deployment prefix `eac03367`. SSR, static
  assets, health, browser RPC, API and HTML 404s, private dynamic caching,
  noindex and disabled test-only session routes passed the remote smoke.
  Static assets returned `nosniff`; dynamic responses did not.
- The owner applied Worker-level Access for Previews only. Unauthenticated
  requests to both URLs returned 302 redirects to Cloudflare Access. The owner
  reported that authorized access to both URLs succeeded; this authenticated
  test was not independently performed by the agent.
- The parent Worker, Preview and uploaded assets remain. Staging and production
  deployment, further resource changes and cleanup remain separately gated.

## Commands actually run

- `bun install --lockfile-only --ignore-scripts`: passed.
- `bun install --frozen-lockfile`: passed in the repository; also passed from
  an isolated clean temporary directory containing the manifest, lockfile and
  Bun configuration.
- `bun run cf:types` and `bun run cf:types:check`: passed after the environment
  placeholders were added.
- `bun run build`: passed after UI integration.
- `bun run check`: passed after integration, including Astro formatting,
  lint, Astro Check, eight unit tests, two Workers tests, six Gitmoji checks
  and the generated-types freshness check.
- `bun run test`: eight tests passed through `bun run check`.
- `bun run test:workers`: two tests passed through `bun run check`.
- `bun run test:commits`: six checks passed.
- `bun run test:e2e`: first run had one HTTP pass and three missing-browser
  failures; after `bunx playwright install chromium`, a second run had three
  passes and one failure because the test looked for the form on the wrong
  page. After correcting the test, a fresh built-workerd run passed all four.
- `bun run typecheck`: initially failed on the Zod validator hook; the routing
  implementer corrected the type; the final `bun run check` passed.
- `.githooks/commit-msg <temporary-message>`: accepted a valid subject and
  rejected an invalid subject. Local `core.hooksPath` was set to `.githooks`
  after confirming it was unset.
- `git diff --check`: passed.

## Historical bootstrap limitations and next action

This section records the pre-B08.2 state, not the current deployment status.

The Starwind CLI was inspected in a separate temporary directory; it
unexpectedly invoked npm there, contrary to the Bun-only policy. It did not
change this repository's manifest or lockfile. Do not repeat that invocation;
verify Bun selection explicitly before future CLI use.

The formatter covers application/configuration code and Astro files; baseline
documentation and OpenCode instruction files are excluded from formatter
checks. The browser bundle smoke checks representative server-only strings, not
a complete proof of bundle provenance. CI has not executed remotely.

ADR 0012 supersedes the earlier shared Astro Session requirement. Smoke tokens
are unauthenticated fixtures, not a credential implementation. Actual guest
identity, expiry/revocation/rotation, CSRF, ownership and safe cart merging
belong to later phases.

Before requesting B08.2, specify and verify independent SESSION KV resources,
the final generated bindings, Access, scoped credentials, resource costs and
cleanup. GitHub CI has not executed. No automatic deployment is enabled.

## Stabilization verification

- `bun install --frozen-lockfile` in a clean temporary directory: passed.
- `bun run check`: passed (31 unit tests, 2 Workers integration tests, 6
  Gitmoji checks, Astro Check, formatting, lint and generated types).
- `bun run build`: passed with `imageService: "compile"`.
- `bun run test:e2e`: passed 13 tests against locally served test and
  production builds in separate directories and an invalid-config Worker.
  Earlier runs exposed a lost Astro `Set-Cookie` and a navigation race; the
  response identity and test synchronization were corrected rather than
  removing assertions.
- `bun run cf:types:check`, `bun run test:workers`, `bun run test:commits`
  and `git diff --check`: passed.
- `CLOUDFLARE_ENV=local bun run build` and `CLOUDFLARE_ENV=staging bun run
  build`: passed. Inspected generated Wrangler configurations contained the
  expected modes, `SESSION` without a resource ID and no `IMAGES` binding;
  the production build preserved the preview mode and SESSION placeholder.
  These checks do not prove remote namespace isolation.
- Starwind 3.7.0 local help/source inspection: `add` supports
  `--package-manager bun`; standalone `init` does not. No additional CLI
  installation was run during stabilization.

Additional stabilization files include `src/server/environment.ts`,
`src/server/session-smoke.ts`, `src/pages/session-smoke/`,
`tests/e2e/session-smoke.spec.ts`, `tests/e2e/production-safety.spec.ts`,
`tests/e2e/generated-config.spec.ts`, `tests/unit/environment-guard.test.ts`,
`tests/unit/session-smoke.test.ts`, `docs/adr/0012-guest-identity.md`, and updated architecture, requirements,
database, roadmap and skill documents. See `git status --short` for the
  complete uncommitted file list.

## Final review corrections — 2026-12-02

- Added structural local SESSION checks and a strict predeployment validator for
  reviewed production and staging artifacts. Synthetic tests cover missing and
  shared SESSION IDs, incorrect Worker and account targets, and unsafe modes.
  Real namespace IDs and the independent approved account manifest are absent;
  passing local tests does not establish remote isolation.
- Consolidated the browser Hono client in `src/lib/api-client.ts`. Added
  `public/_headers` and verified noindex, nosniff and immutable caching for
  fingerprinted assets against built workerd. Dynamic responses remain private
  and non-cacheable.
- Configured 10% sampled persistent Workers Logs, disabled invocation logs and
  traces, and added fixed-code structured diagnostics. Generated production,
  Preview and staging configuration retained the selected settings. No remote
  observability configuration has been applied.
- Investigated types: source-generated declarations do not include Astro's
  build-injected SESSION or Preview vars. A diagnostic type generation from the
  production build included SESSION; `wrangler types --env preview` failed
  because Preview is not a named environment. See `environment-readiness.md`.
- Updated the README, deployment strategy, readiness plan and roadmap. The
  exact remote actions still require separate approval.

Verification on 2026-12-02:

- Clean isolated `bun install --frozen-lockfile`: passed.
- `bun run check`: passed, including 44 unit tests, 2 Workers integration tests,
  six Gitmoji checks and generated-type freshness.
- `bun run build`: passed.
- `bun run test:e2e`: passed 14 tests on built local Workers. Expected
  `invalid_runtime_configuration` log events appeared in the invalid-binding
  test and contained no binding values.
- `bun run cf:types:check` and `git diff --check`: passed.
- `CLOUDFLARE_ENV=staging bun run build`: passed; generated staging and Preview
  observability settings were inspected.
- A limited credential-pattern scan of changed and untracked files found no
  matches; this is not a substitute for a full secret review. `dist/`,
  `.test-dist/` and test reports remain ignored; `worker-configuration.d.ts`
  is an intentionally version-controlled generated declaration.

## Git integration preparation

The generated Wrangler declaration contains trailing spaces in five lines.
`.gitattributes` exempts only that generated file from Git's end-of-line
whitespace check, preserving the exact generated output and keeping
`wrangler types --check` authoritative. Application source remains subject to
normal whitespace checks.

## Changed files

- Toolchain and CI: `package.json`, `bun.lock`, `bunfig.toml`, `.gitignore`,
  `.dev.vars.example`, `.oxfmtrc.json`, `.oxlintrc.json`, `astro.config.mjs`,
  `wrangler.jsonc`, `worker-configuration.d.ts`, `vitest.config.ts`,
  `vitest.workers.config.ts`, `playwright.config.ts`, `.github/workflows/ci.yml`.
- Application: `src/fetch.ts`, `src/middleware.ts`, `src/layouts/Layout.astro`,
  `src/pages/index.astro`, `src/pages/acerca.astro`,
  `src/components/ConnectionCheck.astro`, `src/components/starwind/accordion/`,
  `src/server/api/` and `src/styles/global.css`.
- Tests and Git tooling: `tests/`, `scripts/validate-commit.ts`.
- Documentation and agent instructions: `AGENTS.md`, `opencode.jsonc`,
  `.opencode/agents/qa.md`, `.opencode/commands/bootstrap.md`,
  `.opencode/commands/test.md`, `.opencode/skills/testing/SKILL.md`,
  `docs/02-software-architecture.md`, `docs/05-implementation-roadmap.md`,
  `docs/adr/0011-phase-zero-toolchain.md`, `docs/environment-readiness.md`
  and this file.

The local Git configuration selects `.githooks` as its hooks path. Consult
`git status` and history for the current staging and commit state.
