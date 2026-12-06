# Progress

## Release preparation — validation and alias follow-ups

- Classified the complete change as schema-sensitive because internal catalog
  validation derives from the ORM model. No table definition, migration SQL,
  SQL query, seed data, binding or required database shape changes. Product
  validation preserves the prior four-field contract and scoped queries;
  clean local migrations, seed and repository isolation tests passed. This
  slice does not enable catalog mutations over HTTP.
- After fetching current `main`, verified the previous readiness documentation
  was already merged in PR #11. Staging activation was observed as `true`.
  A local staging-configured artifact passed the deploy-mode validator against
  the protected staging variables, including the current migration digest and
  approved account/database readiness identifiers. These are configuration
  comparisons, not an independent query of remote D1 contents or a hosted
  deployment. Existing staging schema compatibility relies on the documented
  prior migration evidence and the absence of a schema change in this diff.
- The owner authorized commit, PR and staging deployment. PR checks and the
  actual hosted deployment and authenticated smoke still must pass before
  claiming release success. Production is outside this operation.

## Phase 0 follow-up — aliases in scripts and tests

- PRD P13, roadmap B02/B06/B08 maintenance; no Phase 2 feature. Migrated
  cross-directory source imports to the existing `@/` mapping in `src/`, Bun
  scripts, unit/Workers tests and the Playwright configuration test. Kept
  same-directory imports and configuration file paths unchanged; no new
  resolver, dependency or trust anchor was introduced.
- Added a unit test invoking the actual Bun migration digest script and another
  that copies the smoke entrypoint, tsconfig and dependencies from `src/` to a
  temporary directory without `node_modules`, then checks its safe,
  configuration-error exit. Security review identified this dependency-free
  smoke path; no confirmed security defect was found, but the reviewer could
  not inspect the full diff.
- `bun run check` initially stopped on formatting, then on the new smoke
  test's incomplete typed environment; both were corrected. The final run
  passed 125 unit tests, 26 Workers tests and six commit checks.
  `bun run test:e2e` passed 18 tests, including the aliased Playwright test and
  nested E2E seed. `CLOUDFLARE_ENV=staging bun run build` and the staging
  validator in build mode passed, including a separate copied-source fixture
  linked to isolated tooling. This is not the GitHub deploy job.
- `bun run scripts/migration-digest.ts` and `bun run scripts/export-seed-sql.ts`
  passed. The smoke and deployment validators without arguments reached their
  expected fail-closed paths. In an isolated local fixture, applied migrations
  and ran `scripts/seed-local.ts` after changing its imports; the seed passed.
  No existing development database, remote resource or credential was used.
- Next: review the complete diff and run normal approval gates. Remote CI and
  authenticated staging smoke remain unverified; no commit, push or deployment
  was performed.

## D04 follow-up — staging tooling checksum review

- Reviewed the manifest and lockfile diff: only the pinned `drizzle-zod`
  dependency and its lock entry were added. Security review recommended keeping
  literal checksums and all existing staging guards. Updated the two affected
  hashes in `.github/workflows/staging.yml`; the `bunfig.toml` hash did not
  change. These same-revision hashes detect drift, not malicious changes.
- Added a secret-free unit check of the actual workflow checksum block and a
  stale-digest failure case in `tests/unit/staging-workflow.test.ts`. It runs
  with the existing test suite; it does not simulate GitHub's deploy job.
- Extracted the actual workflow block and verified all three checksums with
  `sha256sum --check`. An isolated `bun install --frozen-lockfile` passed in
  `/tmp/opencode/vellora-tooling-GLC44W`. `bun run check` passed with 123 unit
  tests, 26 Workers tests and six commit checks; `bun run build` and
  `git diff --check` passed. No browser flow changed; E2E was not run.
- No remote workflow or deployment was executed. Main merges may trigger
  staging while its activation variable is enabled; review and explicit
  approval remain required before commit, push, merge or deployment. The next
  feature gate remains Phase 2 identity and authorization before catalog RPC
  mutations.

## D04 follow-up — derived internal catalog validation

- PRD P09 (catalog validation) and P05 (identity boundary); roadmap D04
  follow-up only, not completion of A01–A05 or I01. The Hono RPC echo remains
  the only validated example; no catalog endpoint or authenticated context was
  introduced. P02 published-only reads remain future catalog work.
- The current Drizzle Zod documentation describes `drizzle-orm/zod` with an
  ORM release candidate. Installed `drizzle-orm` 0.45.4 does not export that
  path. Instead, pinned `drizzle-zod` 0.8.3, whose published peer ranges include
  the installed ORM and Zod 4.6.7. Registry metadata lists no install lifecycle
  scripts; no dependency was trusted. Context7 was unavailable due to quota;
  consulted https://orm.drizzle.team/docs/zod and package registry metadata.
- `src/modules/catalog/validation.ts` derives the four existing internal
  product fields from the select schema, retaining required status despite its
  database default, explicit text refinements and unknown-key stripping.
  Repository-generated IDs, workspace and timestamps remain separate.
  Generated validation does not replace SQL constraints, authorization or
  domain rules. The independent versioned seed schema is unchanged.
- Verification: `bun run check` passed (122 unit tests, 26 Workers tests and
  six commit checks); `bun run build` passed. A separate Workers test run
  emitted third-party `drizzle-zod` sourcemap warnings but passed. No browser
  flow changed, so E2E was not run. The package's compatibility with a future
  catalog Hono RPC contract is not established by this internal slice.
- Next: after A01–A05, design and test scoped I01 request/response DTOs and
  Hono RPC client/HTTP contracts, with explicit field allowlists, CSRF and
  authorization; reassess the built-in integration during a separately reviewed
  stable ORM upgrade. No migration, deployment, commit or push was performed.
- Review found no confirmed validator defect. Staging's protected tooling
  checksum gate in `.github/workflows/staging.yml` still contains the previous
  `package.json` and `bun.lock` hashes; both differ from the current files.
  Staging deployment would have failed that gate. The subsequent local follow-up
  updates only those two hashes; the Bun configuration hash and all other
  staging controls remain unchanged. See the follow-up below for verification.

## Pre-Phase-2 follow-up — PR #10 merge

- With owner authorization, squash-merged PR #10 as
  `29506fade77bf32d02823f22c377d8a8eb1152da` after its regular and artifact
  checks passed. `STAGING_DEPLOY_ENABLED` remained `true`. Main CI run
  `47534511108` passed checks, staging build, deployment and authenticated
  smoke; the deploy log reported Worker version
  `c38e6768-e565-4b13-a2bf-3a73037a27ea`.
- After that success, and with owner authorization, updated ruleset
  `28553776` to require `checks` and `vellora-artifact-transfer` from GitHub
  Actions integration `15368`, replacing the generic `build` and `verify`
  contexts. Exact ruleset read-back matched the intended change, including
  preserved PR, strict status, deletion, non-fast-forward and empty bypass
  settings; a separate effective-rules query returned the two intended
  contexts. This is configuration evidence, not an adversarial merge test.
  The new check passed in PR #10 and its local guard tests reject failed,
  skipped, cancelled and missing prerequisite results.

## Pre-Phase-2 follow-up — PR #10 checks (historical snapshot)

- PR #10's regular checks passed in run `47534184943`, and its artifact build,
  verify and uniquely named `vellora-artifact-transfer` gate passed in run
  `47534184942` for commit `d481421`. The staging job was skipped on the PR.
  At that time the default-branch ruleset still required `checks`, `build` and
  `verify`; the unique gate was not yet required, and the PR was still open.
  This result was recorded after the CI-tested commit.

## Pre-Phase-2 follow-up — release recovery and check identity

- The owner confirmed this is a single-person project; a second-person review
  requirement is not appropriate. No approving-review requirement was added.
- Prepared `docs/recovery-runbook.md` with release prerequisites, incident
  decisions and cross-resource recovery/reconciliation limits. The D1 drill
  does not establish a production RTO/RPO or a full application recovery.
- Prepared a uniquely named `vellora-artifact-transfer` PR check which runs
  after `build` and `verify`, including when prerequisites are skipped or fail,
  and fails unless both succeeded. Local tests exercise success, failure,
  cancellation, skipped and missing results. Existing required contexts remain
  unchanged while this is unmerged. A safe transition requires PR CI to pass,
  an explicitly approved merge (which may deploy staging), then read-only
  inspection and a separately verified ruleset update to replace the generic
  `build`/`verify` contexts with the unique gate. Until then, reviewers must
  continue to check the existing contexts.

## Pre-Phase-2 follow-up — drill cleanup

- The owner authorized deleting the isolated synthetic drill database if no
  longer needed. Its recovery evidence and migration/fixture hashes were
  recorded below; its temporary local record and local SQLite drill directory
  were no longer present when cleanup was prepared. Before deletion,
  account-scoped metadata matched the recorded UUID and unique name. Primary
  reads confirmed the recorded synthetic template hash, one active workspace,
  six migrations and no rows in the remaining application tables. A first
  attempted aggregate query including provider-internal `_cf_KV` failed; the
  subsequent successful read excluded that internal table. This did not mutate
  data.
- Rechecked five deployed script settings, six Worker Preview Base settings
  and one latest Preview deployment; none referenced the drill UUID at that
  point. Sent one authorized deletion request for UUID
  `6657d83b-e660-4255-9fc8-6ad11dc1ae5f`; Cloudflare reported success. A
  subsequent exact-ID metadata request returned HTTP 404, and a fresh account
  inventory showed the drill UUID absent and all three named environment D1
  IDs still present. No other database was deleted. The historical bookmarks
  in the drill record should not be treated as usable after database deletion.

## Pre-Phase-2 follow-up — isolated remote D1 recovery drill

- With specific owner authorization, created exactly one synthetic drill D1:
  `vellora-recovery-drill-4e47970dd139416198ccb02b745c1a86`, UUID
  `6657d83b-e660-4255-9fc8-6ad11dc1ae5f`, in account
  `172313ac8b361802ca128d312f4fddb6`. Before creation the inventory contained
  five databases; reported total size was 1,527,808 bytes and lagging
  account-wide analytics for the UTC day showed 1,555 rows read and 288
  written. Free limits and their caveats are in `d1-recovery-drill.md`.
- Independently verified the new database name and UUID via account-scoped
  metadata. Inspected settings of five existing deployed scripts, Preview Base
  metadata of six Workers and the latest deployment of the one Preview: no
  binding matched the new ID. This is point-in-time metadata, not proof about
  all historical versions or concurrent changes. No Worker was deployed or
  bound to the drill database by this operation.
- Copied and hash-checked the six migration SQL files into an isolated
  configuration under `/tmp/opencode/vellora-d1-remote-drill-hxloe24l`; applied
  migrations 0000–0005 using Wrangler 4.170.0 to that exact remote ID, then
  independently queried the six migration-history rows. SHA-256 hashes:
  `0000` `5424bc6ee0d5c4b7d58ff5c322bc66ae2d6d0cd09e73a0225aff97ccdf12aa60`;
  `0001` `19f33f7b509538035b968708a83bd63cd0581ae20d99ae7122d1e77421ef8957`;
  `0002` `9e2aa25f44dbbc7c04e1b927f95fe8506a362c7a61651e5257bf57ff79c134cd`;
  `0003` `ebf7da2559b49760b19e3888308ccb2d3f521cd292725f2f04db12530eaeaa89`;
  `0004` `fb67a6428ed57ce1d3a6563e266c6ec100005751c5a138a110823e691e09bada`;
  `0005` `04c46fd18618894b1c9fc17caf3a15a6a6ab2760379217a8b6383b9bbdac5360`.
  The temporary directory and its `record.json` were no longer present when
  cleanup was later prepared; the hashes above were preserved in this document.
  Inserted one synthetic
  template and workspace; seed SQL SHA-256
  `daa51aa5a76458066b23830d2087b85855ce048a15b87ac3cba310d07bb55f42`,
  fixture SHA-256
  `b73112f2a0ab129c6a6ab86899421b2df5cdc42d2bcd28fdc4cfcbe86e958b1d`.
  A primary D1 query confirmed their exact pre-bookmark values.
- After capturing the current bookmark
  `00000001-00000014-00005137-14c56bff28574b05ec213dad785edc29`, changed
  the synthetic workspace and inserted a second one; mutation SQL SHA-256
  `55641e01282c44f8b7d50d60a1cdaaa2172ad8b85339a3f3b1b10cdc9fa14664`.
  A primary D1 read confirmed both changes. Reverified account, database ID
  and name, then made **one** Time Travel restore to the recorded bookmark.
  The provider returned the requested bookmark and previous bookmark
  `00000001-ffffffff-00005137-43a39901884fb43592f220f0b316e3d5`.
  No undo or retry was performed.
- Primary D1 reads after restore confirmed the original template/workspace,
  absence of the later workspace, all six migration rows, three immutable
  template triggers and an empty foreign-key check. Attempts to update the
  immutable template and insert an invalid foreign key were rejected; a final
  read confirmed the expected restored data. Restore began at
  `2026-12-04T14:36:55.903120Z`, the provider returned at
  `14:36:58.121564Z`, and the first verification completed at
  `14:37:12.048907Z`; approximately 16.15 seconds is this exercise's
  observed interval, not a production RTO.
- This demonstrates one synthetic D1 Time Travel restore, not recovery of a
  real environment, an application deployment, concurrent writes, other
  services or a release recovery plan. At that time the drill database was
  retained, and no deployment, billing or resource deletion was performed.
  Its later authorized cleanup is recorded above. No Preview, staging or
  production database was restored or mutated. This follow-up and the plan
  remain local and uncommitted.

## Pre-Phase-2 follow-up — remote recovery plan

- Prepared `docs/d1-recovery-drill.md` for a separately authorized,
  synthetic-only D1 Time Travel exercise on a new, unbound database. Read-only
  Wrangler inventory returned five D1 databases, including the three named
  Vellora environment databases; official documentation lists a Free limit of
  ten. This is a point-in-time count, not a guarantee of available write,
  read or storage quota. Installed Wrangler 4.170.0 help identifies Time Travel
  info and restore as remote operations. No database was created, written,
  restored or deleted, and no credentials were exposed. The plan and this
  follow-up remain local and uncommitted.

## Pre-Phase-2 follow-up — required artifact checks

- With owner authorization, updated GitHub repository ruleset `28553776`
  `Protect main` to require GitHub Actions contexts `build` and `verify`, in
  addition to the existing `checks`, all with integration ID `15368`. A fresh
  ruleset read exactly matched the intended update and independently querying
  effective rules for `main` returned all three contexts. The ruleset remains
  active and strict, requires PRs, has no configured bypass actors, and
  retains its existing deletion and non-fast-forward rules. No staging
  variable, deployment or other remote resource was changed.
- This is provider configuration and read-back, not an adversarial merge test.
  The context names `build` and `verify` are generic and identify the GitHub
  Actions integration, not a workflow-specific trust anchor; avoid creating
  other jobs with the same names. GitHub documents that conditionally skipped
  jobs can be treated as successful and skipped workflows can leave required
  checks pending. Review changes to required workflow triggers and job
  conditions carefully. This follow-up remains local and uncommitted.

## Pre-Phase-2 follow-up — PR #9 merge

- With owner authorization, squash-merged PR #9 as
  `e2968a768804a6ed07bed1081430a2dea65c75e5` after its regular checks and
  secret-free artifact build/verify passed. `STAGING_DEPLOY_ENABLED` remained
  `true`. Main CI run `47349436693` passed checks, staging build, protected
  artifact upload/download, staging deployment and authenticated Access smoke.
  The deploy log reported Worker version
  `025a41ef-00e9-49af-90e4-ff15dda64344` for the merged SHA. No annotations
  were reported for the checks or staging deployment jobs. This record is a
  local uncommitted follow-up so it does not trigger another main deployment.

## Pre-Phase-2 follow-up — PR artifact transfer

- PR #9's secret-free artifact workflow passed both build and second-runner
  verification in GitHub Actions run `47348906066`; the regular CI checks also
  passed in run `47348905903`. These runs tested the PR revision containing
  commit `24851e0`. The new workflow exercised the same pinned upload/download
  Actions and archive verification, but not the protected staging environment,
  its deployment credentials, actual deployment or smoke. Its `build` and
  `verify` checks are not currently configured as required by the observed
  default-branch ruleset; reviewers must check them explicitly. The PR remains
  open and merging can automatically deploy staging. This result is a local
  documentation update, not part of the CI-tested commit.

## Pre-Phase-2 follow-up — PR CI

- PR #9 checks passed in GitHub Actions run `47348192767` for commit
  `f852df4b18a48e442a515650f22ec72645ca3c66`, with no check-run
  annotations. The staging job was skipped, so this does not verify its new
  artifact upload/download Actions, deployment or smoke. The PR remains open;
  merging it may automatically deploy staging because
  `STAGING_DEPLOY_ENABLED` is `true`. This follow-up is a local documentation
  change, not part of the CI-tested commit.
- Prepared a separate secret-free PR workflow that builds a staging-configured
  artifact, uploads it and verifies its SHA and manifest on a second runner
  using the same pinned upload/download Actions as staging. It performs no
  deployment and receives no cloud credentials. Its GitHub execution and
  compatibility with the actual protected deployment remain to be verified.

## Pre-Phase-2 follow-up — schema policy and branch protection

- Adopted the explicit manual schema-changing PR policy in
  `docs/deployment-strategy.md`: classify the whole diff, use dedicated D1 for
  schema-changing Previews, review expand/contract and recovery, and prepare
  independently verified migration readiness before merging code that could
  automatically deploy to staging. Current digest validation does not detect
  every schema-dependent code change or prove remote database contents.
- Read-only GitHub inspection on 2026-12-04 found active repository ruleset
  `28553776` for the default branch. Effective rules require a PR and strict
  `checks` from GitHub Actions, block branch deletion and non-fast-forward
  updates, and the ruleset has no configured bypass actors. Repository settings
  allow squash merging but not merge commits or rebase merging. The ruleset
  requires zero approving reviews. This is observed configuration, not proof
  from an attempted bypass or a second-person review. No remote setting changed.
- Prepared SHA-pinned Node 24 Actions upgrades on branch
  `chore/pre-phase-2-readiness`: checkout v7.0.1, setup-node v7.2.0,
  upload-artifact v7.0.2 and download-artifact v8.0.2. Automatic
  package-manager caching is explicitly disabled. Official action metadata
  confirms the artifact ID inputs/output and Node 24 runtime for the pinned
  artifact versions. Local checks and browser tests do not exercise GitHub's
  hosted action runtime or the protected staging artifact transfer. GitHub
  verification remains pending and must not be described as completed.
  `bun run check` passed 107 unit tests, 26 Workers tests and six commit checks;
  `bun run build`, `bun run test:e2e` (18 tests) and `git diff --check` passed.
- With specific owner authorization, performed a local-only synthetic SQLite
  backup and restore on 2026-12-04 in
  `/tmp/opencode/vellora-recovery-drill-npKy4Adn`. Applied the six existing
  migration SQL files to a newly created source database, inserted a synthetic
  template and workspace, backed it up, changed and added source rows, then
  restored the backup into a new isolated file. The restored snapshot contained
  the original workspace and template, excluded the later source changes, and
  matched all 85 schema objects. SQLite integrity and foreign-key checks passed;
  the immutable-template trigger and foreign-key rejection also passed. The
  source retained its later changes, and the backup SHA-256 remained
  `517b6fdef7dfedde4f329f32ceb71bab271b07a8a3590ddc7287814d49b46c4f`.
  The local elapsed time was 0.016 seconds and is not a remote RTO.
- This was SQLite's local backup API, not a D1/workerd or Cloudflare Time Travel
  restore, real catalog seed, backup of remote data, or end-to-end Worker
  recovery. Cloudflare documents Time Travel restoration as an in-place
  destructive operation and Free retention as seven days. A separately
  authorized remote recovery drill and release recovery plan remain pending
  before public release. No remote restoration, database deletion,
  provisioning or account change was performed.

## D05 — merge and staging follow-up

- PR #8 checks passed in run `47345019883` for head `6c244ac49cb83a7506268d9ee462d2dcf21f068e`.
  With the owner's authorization, squash-merged it as
  `3aa232f2653bb34027e67632f5ca1e8e6543b413`. The repository variable
  `STAGING_DEPLOY_ENABLED` remained `true`, so the main push can trigger a
  staging deployment. Main CI run `47345444704` passed checks, staging build,
  staging deployment and authenticated Access smoke. The deploy log reported
  Worker version `c9ac171e-3833-41da-aca0-e7dc9fffd325` for the merged SHA.
  GitHub also reported Node 20 action deprecation warnings. This follow-up
  remains a local uncommitted documentation change; pushing another main
  commit would trigger staging again.

## D05 — 2026-12-04, Preview runtime evidence completed

- On the owner's broad D05 authorization, rechecked PR #8: head
  `4ce109d30a992c19c99e47f8473baac332c561a7` and CI checks passed; remote
  `main` remains `dddcfca48e1fa9693e58426d4b9bac4bad8a07bb`.
  `STAGING_DEPLOY_ENABLED` is `true`. No merge or staging change was made.
- Wrangler authentication was usable; the diagnostic reported missing billing
  scope, which was not requested or enabled. Before deployment the account
  reported one Preview, two `pr-1` deployments, exact Preview identity
  `c2339e66823b43678e04de2c42f71231` and zero `secret_text` entries in
  latest deployment `86e612e7-4f1e-420d-a19e-8aafa821ff51`. The existing
  Preview denied an unauthenticated readiness request with an Access redirect.
- The previously generated synthetic marker
  `57537652-bfb3-4593-b225-e58d4fe458bb` was still valid: an administrative
  read returned the exact expected value and its listing reported expiry
  `2026-12-04T14:22:15Z`. Its original absence checks and Preview-only write
  are documented below. No new KV write or deletion was performed.
- Exported the CI-passing commit to `/tmp/opencode/vellora-d05-fresh-J42KZY4n`,
  verified every tracked blob and the installed dependency lockfile, and built
  without Cloudflare credentials with that marker and probe expiry
  `2026-12-04T14:15:00Z`. The 43-file dist path/size/SHA-256 manifest hashes
  to `2aeca41f66634714f91faee1e0acd224da21c320c221efe758793474a3263f42`.
  The entry contains the enabled probe, correct UUID and equivalent minified
  expiry `17963937e5`. Generated preview settings match the expected D1/KV;
  top-level production bindings also exist in the generated configuration.
- Repeated the actual Wrangler upload-path simulation in an isolated network:
  the synthetic server rejected deployment, and captured the expected binding
  allowlist, Preview DB and SESSION, and 34 module parts including the matching
  entry. The captured module manifest hash is
  `4e03e5376f87836e7922811048144dbd0f8df8b7055d04fb9dc9150f4f44382c`.
  The simulated empty asset session and secrets are not the real upload.
- Immediately rechecked identity, headroom, latest secret types, marker,
  expiry and artifact hash, then ran the pinned Wrangler under Node against
  `pr-1`. It succeeded, including an authorized asset-upload session against
  the `vellora` parent, and created deployment
  `125b98b0-4e6a-4c87-9d35-64c0b58385e7`. The provider did not return an
  independent digest of the complete uploaded multipart artifact; the local
  manifest and simulation are provenance evidence, not that digest.
- Independently queried that exact deployment's environment: `DB` is D1
  `ac12de0b-52f2-4715-bc48-0a58a2094d4b` and `SESSION` is KV
  `0ac91137993547ab9bc0fb39b577ce13`, distinct from the configured staging
  and production IDs. The deployment has seven expected binding names and no
  `secret_text`; the Preview now has three deployments. This does not claim
  hardware isolation.
- Unauthenticated requests to both `/api/readiness` and
  `/api/preview-kv-probe`, on both the stable and unique deployment origins,
  returned 302 to `lickandloadblog-pages.cloudflareaccess.com`; redirects
  were not followed. The human Access policy screenshots and prior human login
  are recorded below; authenticated checks on this deployment remain pending.
  The unique origin is
  `https://125b98b0-vellora.alvarourenacarrillo11.workers.dev`.
- At approximately `2026-12-04T13:33Z`, before the probe and marker expired,
  the owner reported signing in through Access and observing
  `{"status":"ready"}` on both `/api/readiness` and `/api/preview-kv-probe`
  at the unique deployment origin above. The assistant did not receive or use
  an Access cookie or staging credentials. This is owner-reported authenticated
  runtime evidence, correlated with the independently inspected deployment
  bindings and unauthenticated denials, not an independently captured HTTP
  status or provider-side artifact digest.
- The three agreed D05 runtime evidence requirements are met with those stated
  limits; D05 is complete. The probe expires at `14:15Z`, and the synthetic KV
  marker expires at `14:22:15Z` without cleanup. Do not reuse either. This
  evidence does not establish hardware isolation or general KV consistency.
  Schema-changing PR policy, remote branch protection, Actions Node warnings,
  and a recovery drill remain follow-up work. Do not start Phase 2 before
  discussing and prioritizing the remaining work with the owner.
- Documentation verification: `git diff --check`, `bun run format:check` and
  the Gitmoji subject validator passed. The previously passing CI tested the
  source commit, not this later documentation-only commit or the exact remote
  artifact. No staging deployment or `STAGING_DEPLOY_ENABLED` change was made
  during this verification.

## Session handoff — 2026-12-04, finish D05 with owner authorization

This section supersedes earlier handoff instructions that require stopping to
ask for each ordinary D05 operation. Start with `git status --short --branch`;
preserve all existing changes and never stash, reset or overwrite them.

### Owner authorization and boundaries

- The owner explicitly grants broad authorization to finish this work: run
  local and remote commands, refresh Wrangler authentication, perform the
  necessary narrowly scoped KV writes, build and deploy a Preview, inspect
  Access and bindings, commit and push changes, open/close PRs or merge when
  appropriate. Do not repeatedly ask for permission for ordinary D05 steps.
  The owner explicitly says production has no real users and there is no
  Cloudflare billing configured; the previous absolute prohibition on touching
  the `vellora` parent for Preview assets is lifted. This is authorization,
  **not** evidence of successful deployment or an instruction to deploy
  production.
- Stay on Cloudflare Free. Do not enable billing, upgrades, paid services or
  live payments. Avoid unrelated production changes, and do not delete
  resources, restore databases or discard files without a clear, specifically
  authorized need. A Preview deployment at a limit can automatically delete
  an older Preview/deployment: recheck counts and stop before that happens.
  Do not reveal tokens or send staging Access credentials to Preview.
- `STAGING_DEPLOY_ENABLED=true` must not be changed without specific approval.
  A successful push/merge to `main` may automatically deploy staging. The owner
  now authorizes merges as needed, but first verify CI, review the impact and
  record the staging result. Do not start Phase 2 until remaining work is
  reviewed and prioritized with the owner after D05.

### Current Git and remote evidence

- Branch `feat/preview-runtime-verification` has PR #8 open against `main`:
  <https://github.com/GaXxO-dev/vellora/pull/8>. Its remote head
  `4ce109d30a992c19c99e47f8473baac332c561a7` passed checks in CI run
  `47323645780`; staging was skipped. Recheck before relying on this.
- `docs/progress.md` is modified, unstaged and contains this session's local
  evidence after the pushed commits. Preserve it; it is not in PR #8 yet.
  The owner authorizes including it in a future commit. The earlier pre-existing
  skill and progress changes were explicitly approved and included in commits
  `4ce109d` and `1a0e93e`; probe code is in `0748814`. No merge has happened.
- D05 **remains open**. Owner requires all three for the *same* deployed
  Preview: independently inspected effective Preview `DB` and `SESSION` IDs;
  unauthenticated Access denial and authenticated `/api/readiness` with real D1
  query; and a synthetic marker read through the deployed Worker `SESSION`.
  Direct D1/KV administrative tests passed previously but are not runtime or
  physical-isolation evidence. Staging readiness passed in CI `47297605540`.
- At the most recent read-only preflight, `pr-1` had two deployments, one
  Preview existed, the latest deployed Preview had zero `secret_text` entries,
  expected Preview SESSION and **no DB**, and both URLs redirected to Access
  without credentials. Owner screenshots show Worker Access set to Previews
  only with an Allow policy for account members; the owner confirmed human
  login to the old `pr-1`. The exact team, more-specific rules, future
  deployment inheritance and authenticated readiness remain unverified.

### Marker, artifact and deployment procedure

- Fresh synthetic marker UUID `57537652-bfb3-4593-b225-e58d4fe458bb` was
  observed absent by list/read in both verified KV namespaces and then written
  only to Preview with a one-hour TTL. The first read was 404; a later
  read-only check at `2026-12-04T13:25Z` returned HTTP 200 and the exact
  expected value. Its listing reports expiry `2026-12-04T14:22:15Z`. It is
  synthetic, not a credential. If still valid it can be used for this one
  attempt; otherwise generate a fresh UUID, check both namespaces, and write
  a new Preview-only marker with TTL. KV negative caching and propagation can
  yield temporary 404; distinguish ambiguity from success. Do not reuse expired
  markers or delete keys without a separately clear need.
- The previous compiled probe artifact used another UUID and expired at
  `12:04:15.434Z`; **do not deploy it**. Build a fresh time-limited artifact
  from the CI-passing source, using the currently valid marker UUID, isolated
  local files and no cloud credentials during build. Inspect source, lockfile,
  exact opt-in UUID and expiry, generated config, module/assets manifests and
  hashes. A CI pass is not proof of the separately built exact artifact.
- Wrangler 4.170.0 local offline simulation extracted only Preview bindings and
  captured 34 module parts including an exact match for `entry.mjs`. It also
  showed that `wrangler preview` PATCHes existing Preview settings and starts an
  asset-upload session against the parent Worker script; the owner now
  authorizes those operations for D05. It can also create a missing parent or
  Preview and inherit old Preview secrets; verify exact parent/Preview identity,
  headroom and latest secret types immediately before deploy and fail closed on
  unexpected state. `--ignore-base-config` does not prevent inheritance from
  the existing Preview. Inspect the exact upload and resulting deployment, not
  merely the generated top-level production bindings or CI source.
- Before sending any authenticated human request to a newly deployed Preview,
  verify the exact target origin and Access policy. The owner can authenticate
  in their browser; do not request or expose their cookie. Obtain an actionable
  owner-assisted readiness and KV result if no independently safe automation
  credential exists. Correlate success with the exact deployment and effective
  binding IDs; no staging credentials in Preview.
- On ambiguous upload, failed smoke or unexpected state, inspect and report
  rather than retrying blindly, restoring or deleting. Leave markers to expire
  unless narrowly authorized cleanup is necessary. Record evidence and
  limitations here and only then consider D05 closure; separately discuss
  schema-changing PR policy, remote branch protection, Actions Node warnings,
  and the recovery drill before public release with the owner.

### Local diagnostic notes

- The naive asset-free experiment is not deployable evidence: under Node
  26.13.1 the assets-enabled control returned readiness 200, but an otherwise
  asset-free local config returned 500 for API routes. Earlier 503s were caused
  by running Wrangler under Bun. Use Node for Wrangler's runtime; Bun remains
  the sole package manager. Details and preserved `/tmp/opencode` fixtures
  appear in the D05 entries below. Do not delete them.
- `deployment-environments` skill contains an outdated staging-status sentence;
  `docs/deployment-strategy.md` and the evidence above are more current.

## D05 — read-only Preview preflight follow-up

- The owner approved and the session created three local commits on
  `feat/preview-runtime-verification`: `0748814`, `1a0e93e` and `4ce109d`.
  The pre-existing progress and Cloudflare skill changes were included with
  explicit approval. No push or deployment was performed.
- With separate owner approval, read the Preview and deployment inventories:
  the API returned one Preview and two deployments for `pr-1`. The latest
  deployment's environment reported zero `secret_text` bindings. This does not
  establish Preview Base contents, inheritance into a future deployment or
  effective bindings of a future deployment. The account-level Access
  application list returned zero entries; that alone does not establish Access
  coverage or the absence of policies at another scope.
- Unauthenticated requests to the stable and latest deployment URLs initially
  returned 403 with the default client. Repeating with a browser-like user agent
  returned 302 to a `cloudflareaccess.com` domain for both; redirects were not
  followed and no Preview credentials were sent. The cause of the initial 403,
  exact Access team and policy, authenticated behavior and coverage of future
  URLs remain unverified. Preview Base was not queried because the installed
  Wrangler reads it through the parent Worker metadata, and this approval did
  not authorize inspecting production Worker metadata.
- D05 remains open. No remote mutation, deployment, variable or credential
  change, push, merge, restoration or deletion occurred.
- Subsequent public documentation review found that Access can apply at
  hostname/path, Worker or account scope, in that precedence order. A dashboard
  view of Preview Base is documented separately from production settings. The
  installed Wrangler 4.170.0 deployment builder explicitly inherits
  `secret_text` bindings from the latest existing Preview deployment; this is
  local source inspection, not proof of a later deployment's effective secrets.
  The owner can inspect Preview Base and Access in the dashboard without
  revealing values; no dashboard action or remote account read was performed
  during this documentation review.
- Owner-supplied dashboard screenshots show Worker Access set to Previews only,
  with an Allow policy for Cloudflare account members, and one Allow policy
  listed in that application. The `pr-1` settings screenshot shows four
  non-secret variables and a Preview SESSION binding, with no DB binding or
  secret displayed. This screenshot is `pr-1`, not Preview Base; it does not
  establish Base contents, absence of more-specific hostname policies, or
  successful authenticated access to the exact runtime endpoints. No changes
  to the dashboard or remote resources were made by the assistant.
- The owner reported that the dashboard shows only `pr-1` and Production, not
  a separate Preview Base view, and that Production displays no variables or
  secrets. This owner report does not establish Preview Base contents or
  inheritance. Do not require the owner to modify the dashboard to find it.
- The owner reports successfully signing in and reaching the Vellora page on
  the current `pr-1` URL. This is owner-reported authenticated access to the
  existing Preview, not an authenticated readiness or KV runtime check on a
  future deployment.
- With separate owner approval, pushed only the three existing commits to the
  new remote branch `feat/preview-runtime-verification`; a read-only remote
  ref check confirmed `4ce109d30a992c19c99e47f8473baac332c561a7`. The
  subsequent local progress updates were not included. No PR, merge, main push
  or deployment was performed.
- With separate owner approval, created PR #8 from that branch to `main`.
  CI run `47323645780` passed its checks for PR head
  `4ce109d30a992c19c99e47f8473baac332c561a7`; the staging job was skipped.
  No merge, main push or deployment was authorized or performed. CI does not
  establish the exact future time-limited artifact or deployed runtime.
- A separately approved read-only preflight reconfirmed the open PR head and
  passing CI, but the Cloudflare API returned HTTP 401 for Preview inventory,
  deployment inventory, Preview metadata and latest-deployment metadata.
  A subsequent approved local metadata check found the recorded OAuth token
  expired. This is consistent with the 401 but does not independently prove
  its sole cause. No credential refresh or change was attempted. Updated
  headroom, latest secret types and URL checks remain unverified. No marker was
  generated, no artifact was built and no deployment or mutation was performed.
- After the owner reported reauthenticating Wrangler, the previously approved
  read-only preflight was resumed. The approved account appeared in the complete
  returned account inventory. One Preview and two `pr-1` deployments were
  reported; latest matched deployment `86e612e7-4f1e-420d-a19e-8aafa821ff51`,
  whose environment contained zero `secret_text` entries, no DB and a KV-type
  SESSION. The stable and latest deployment URLs each returned unauthenticated
  302 redirects to a `cloudflareaccess.com` domain with a browser-like user
  agent; redirects were not followed and no Preview credentials were sent.
  These are point-in-time results; Access policy screenshots and the owner's
  authenticated browser check are recorded above. Preview Base and the exact
  future artifact and runtime remain unverified. No marker was generated and
  no build, remote mutation or deployment was performed.
- With separate owner approval, generated synthetic UUIDv4
  `b62355d7-d97c-4fbd-be56-501a2fa654f2`, verified the expected Preview and
  staging KV namespace names and IDs, and checked its probe-key prefix and
  exact key in both namespaces. Both lists were empty and both exact-key reads
  returned 404; these are point-in-time observations subject to KV eventual
  consistency and cached absence. Account-wide KV analytics for 2026-12-04
  UTC reported 8 reads, 2 writes, 2 deletes and 9 lists; analytics may lag and
  are not a real-time quota guarantee. The preparation itself wrote no marker.
  No remote write, build or deployment was authorized or performed.
- With separate owner approval, reverified both KV namespace names and IDs and
  observed the marker key absent by prefix listing and exact read in both.
  Wrote only the `b62355d7-d97c-4fbd-be56-501a2fa654f2` synthetic marker to
  Preview with a 3600-second TTL; the API reported success. Its immediate
  administrative value read returned 404, so the session stopped rather than
  retrying or treating the result as success. The result is ambiguous under KV
  eventual consistency; its precise cause is unknown. This was observed before
  2026-12-04 11:28:37 UTC. No staging write, deletion, build or deployment was
  performed. Any continuation or cleanup needs separate owner approval.
- With separate owner approval, performed one more administrative read of the
  same Preview key; it again returned 404. No retry, write or deletion was
  performed. The successful write response and two 404 reads remain ambiguous;
  no runtime evidence or successful marker read is claimed.
- With separate owner approval, listed only the exact synthetic marker prefix
  in Preview. The list contained the one exact key and reported expiration
  `2026-12-04T12:28:32Z`. This confirms listing metadata, not that the marker
  value can be read or that a deployed Worker can read it. No write or delete
  was performed.
- With separate owner approval, performed one subsequent administrative read
  of the Preview marker; it returned HTTP 200 and the exact expected synthetic
  value. This does not establish a deployed Worker KV read. No further write,
  deletion, build or deployment was performed.
- With separate owner approval, exported the exact CI-passing commit to
  `/tmp/opencode/vellora-preview-artifact-ULksj8RO` and attempted an isolated
  frozen Bun installation without Cloudflare credentials. Bun 1.3.13 failed
  extracting `@img/sharp-libvips-linux-x64`; no artifact was built. Local
  filesystem and inode checks showed ample available capacity, but the precise
  failure cause remains unknown. The partial isolated directory was preserved;
  no retry, deletion, remote action or deployment was performed.
- With separate owner approval, retried only the frozen installation with
  diagnostics in a new isolated source export at
  `/tmp/opencode/vellora-preview-diagnostic-hKNF6yRp`. The installation passed.
  This does not establish why the first attempt failed. Both directories remain
  intact; no artifact was built and no remote action occurred.
- With separate owner approval, verified 181 tracked source files in that
  isolated export against CI-passing commit `4ce109d30a992c19c99e47f8473baac332c561a7`
  and built with no Cloudflare credentials in the process environment.
  The opt-in UUID and exact expiry `2026-12-04T12:04:15.434Z` are embedded in
  the output. The 43-file `dist` tree's canonical path/size/SHA-256 manifest
  hashes to `4786549b63363221244e5874c50002d1ae7e2f5a041d9709d5cfb13f7b47ce09`;
  this is a tree manifest hash, not evidence of provider-uploaded bytes.
  Generated `previews` settings name the intended Preview D1 and KV, but the
  same generated configuration also contains top-level production bindings.
  Do not deploy it without independently verifying the exact Preview upload
  path, artifact provenance and effective bindings; no deployment is approved.
  The Astro build displayed its anonymous telemetry notice; whether a telemetry
  request occurred was not checked. No Cloudflare remote action was performed.
- Local static review of installed Wrangler 4.170.0 found that the Preview
  deployment settings builder extracts bindings from `config.previews` and
  top-level assets, while separately inheriting latest Preview `secret_text`
  bindings. Its Preview handler calls `buildWorker`; with `no_bundle` it still
  collects modules and source maps and constructs the multipart upload, so the
  `dist` tree manifest is not a hash of the full uploaded request. The
  orchestration can create the parent Worker when it sees Worker-not-found,
  create a Preview when absent, and patch an existing Preview's settings
  before creating a deployment. These branches must not be assumed impossible
  because of an earlier inventory. Static source inspection is not an
  end-to-end proof of actual generated settings, upload bytes or deployed
  bindings. No Preview command or Cloudflare request was run in this review.
- With separate owner approval, ran a no-network local harness in the isolated
  build directory that invokes the installed Wrangler's extracted binding
  helpers against the generated configuration. The result exactly matched the
  expected Preview DB, SESSION, four variables and ASSETS allowlist; top-level
  production bindings did not enter that simulated extraction. The built `dist`
  manifest hash was unchanged. This harness did not run the Preview command,
  collect its actual upload modules or block its parent/Preview creation and
  configuration-update paths. Those safety and upload-provenance gates remain
  unresolved. No credential, remote action or deployment was used.
- A local `unshare --net true` capability check failed with `Operation not
  permitted`; do not assume this host can enforce a separate network namespace
  for a real-command mock. No Preview command was run.
- A later local `bwrap --unshare-user --unshare-net` test successfully blocked
  an external TCP connection while allowing isolated loopback. With separate
  approval for a no-network simulation, ran the actual Wrangler Preview command
  inside that sandbox against a synthetic loopback API and dummy token, using
  an isolated copy of `dist`. The mock denied every non-GET request. Wrangler
  queried the simulated existing `pr-1`, then attempted a PATCH to its settings;
  the mock denied it and Wrangler exited with failure. No request reached
  Cloudflare. The test did not reach or capture the deployment upload, and does
  not establish effective bindings or prevent creation outside this mock. The
  isolated files remain at `/tmp/opencode/vellora-preview-netmock-E8JoQktQ`.
- With separate owner approval, ran a second isolated-network Wrangler mock at
  `/tmp/opencode/vellora-preview-capture-bQ2y6LIm`, with only dummy credentials.
  The loopback server accepted a synthetic PATCH and returned a synthetic empty
  asset-upload session, then captured and rejected the deployment POST. It
  observed the expected seven binding names, with Preview DB and SESSION IDs;
  34 captured module parts included an entry matching the built `entry.mjs`.
  Their canonical name/size/SHA-256 manifest hashes to
  `f412a3131586c904ffb0e9113da60d8d56c598b3b9e13e3586f077d5b018d8ac`.
  The mock's empty asset session and empty prior secrets are synthetic; this
  does not verify actual asset uploads, inherited secrets, full multipart bytes,
  external deployment behavior or deployed bindings. External TCP was blocked
  in the sandbox; no Cloudflare request or actual deployment occurred.
- Public Cloudflare documentation says Preview uploads assets from the branch
  and that static asset manifests are associated with Worker versions; it says
  uploading new files does not change earlier versions' assets. The documented
  direct-upload flow nevertheless starts an asset-upload session at the parent
  Worker script endpoint, matching the local mock. The docs do not establish
  that this shared-parent operation meets the owner's instruction not to touch
  production, nor the exact Preview deployment semantics or cost for this
  account. Do not treat version immutability as authorization for that remote
  mutation. References: `https://developers.cloudflare.com/workers/previews/configuration/`
  and `https://developers.cloudflare.com/workers/static-assets/direct-upload/`.
- Investigated a no-assets alternative in an isolated `bwrap` network namespace,
  using copied build modules, local-only D1/KV IDs, local migrations and the
  synthetic seed and KV marker. The first fixture omitted generated module
  rules and could not start; retaining those rules allowed workerd to start,
  but `/api/health`, `/api/readiness`, `/api/preview-kv-probe` and `/` all
  returned 503. An assets-enabled local control using the same isolation also
  returned 503 for the tested routes. Miniflare logged a failed attempt to
  fetch Request.cf and fallback to a placeholder; the cause of the 503s was
  not established. Therefore the test is inconclusive, not proof either that
  assets are required or that an asset-free deployment works. No Cloudflare
  network or credentials were used; fixtures remain at
  `/tmp/opencode/vellora-no-assets-local-soIozQD2`.
- A later diagnostic identified the 503 response body: Wrangler was being run
  under Bun, whose fetch/dispatcher behavior prevents its local forwarding.
  Repeating under Node 26.13.1 with the same isolated D1/KV fixture produced
  readiness HTTP 200 and root HTTP 200 in the assets-enabled control. With
  assets removed, readiness and the KV route returned HTTP 500 with a missing
  `fetch` on an undefined value; root returned HTTP 200. This is local evidence
  that the naive asset-free configuration fails for these API routes, not proof
  about every possible deployment configuration. The old probe returned 404
  in the control because its embedded expiry has elapsed; the remote marker
  also passed its recorded expiry. Neither expired artifact nor marker may be
  reused for a future attempt. No cloud requests were made in this comparison.
- After the owner granted broad permission for local and remote commands and
  clarified there are no production users or billing, the session stayed within
  the existing D05 resources and Free plan, without a production deployment.
  Wrangler's expired OAuth session was renewed non-interactively; credentials
  and permissions were not printed. PR #8 checks still passed for the same
  head, and a fresh read-only preflight observed one Preview, two `pr-1`
  deployments, zero latest `secret_text` entries, and unauthenticated Access
  redirects for both URLs. Account KV analytics reported low usage, subject to
  lag.
- Generated fresh UUID `57537652-bfb3-4593-b225-e58d4fe458bb`, observed its
  exact key absent via list and read in the verified Preview and staging KV
  namespaces, and wrote only the Preview marker with TTL 3600 seconds. The
  provider reported success, but the immediate administrative read returned
  404. The session stopped; no build, retry, deletion, staging write or
  deployment followed. This was observed before `2026-12-04T13:22:28Z`.
  The local file `/tmp/opencode/vellora-d05-marker-57537652-bfb3-4593-b225-e58d4fe458bb.json`
  is the original pre-write creation record and does not reflect the write.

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
