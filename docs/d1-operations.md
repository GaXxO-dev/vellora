# D1 operations — manual readiness

The owner created the three databases in the approved account. Preview and
staging have migrations 0000–0005 and the synthetic `catalog-v1` seed. A
staging deployment and authenticated readiness smoke passed in the same CI run.
An approved direct administrative marker test demonstrated data separation
between Preview and staging D1; it did not test a deployed Preview runtime or
physical hardware isolation. Production D1 was last reported empty. See
`progress.md` for evidence and remaining limits.

All commands below are procedures, not approval to execute them again. The
production database must remain empty during D05. Never use schema push remotely.

| Environment | Database | ID |
| --- | --- | --- |
| Preview | `vellora-preview-db` | `ac12de0b-52f2-4715-bc48-0a58a2094d4b` |
| Staging | `vellora-staging-db` | `4ef78b07-91b6-4b66-8ed3-1e08633c6aec` |
| Production | `vellora-production-db` | `1dfc195f-f165-4515-aef5-da69a2464995` |

Use the shared Preview database only for compatible schemas and tests that
accept shared state. Incompatible migrations and physically isolated tests
require an explicitly approved dedicated database; never provision or migrate
one automatically. Always verify the account, ID, configuration, migration
history, exact reviewed source content and active Worker compatibility before
executing any operation. Squash merges may change commit SHA; compare reviewed
content and ordered migration digest, not branch and merge SHA equality.

## Protected staging variables

The owner maintains the `staging` GitHub Environment and its restrictions.
The six D1 target and readiness variables were approved and configured for the
staging deployment recorded in `progress.md`. `PREVIEW_D1_ID`, `STAGING_D1_ID`,
and `PRODUCTION_D1_ID` correspond to the IDs above. After a separately approved
future staging migration and schema verification, the owner independently sets
`STAGING_D1_MIGRATIONS_SHA256` to the output of
`bun run scripts/migration-digest.ts` for that reviewed history. Do not copy
the build's output into the protected variable automatically. The digest
identifies files, not the current remote database: invalidate and independently
reverify it after restoring, changing the destination or detecting drift.
The owner also sets `STAGING_D1_READY_ACCOUNT_ID` and
`STAGING_D1_READY_DATABASE_ID` to the account and D1 IDs independently
verified during migration. Staging deployment fails closed until all protected
values match. Clear these readiness values on destination change or restore.

The manual `scripts/validate-deployment.ts` manifest additionally requires
`previewD1Id`, `stagingD1Id`, `productionD1Id`, and independently approved
`previewD1MigrationsSha256`, `stagingD1MigrationsSha256` and
`productionD1MigrationsSha256`, plus each corresponding
`previewD1ReadyId`, `stagingD1ReadyId`, `productionD1ReadyId` and
`previewD1ReadyAccountId`, `stagingD1ReadyAccountId`,
`productionD1ReadyAccountId`, along with its existing account and SESSION
fields. The manual validator applies the strict generated-config allowlist to
both production and staging. Since production is intentionally empty,
production readiness evidence must not be supplied during D05.

## Proposed migration procedure

After separate approval, confirm the explicit ID with `wrangler d1 list --json`
and `wrangler d1 info <database-name> --json`, compare the Preview binding with
`wrangler.preview-migrations.jsonc`, review each SQL file and digest, verify a
recovery point and serialize operations on the target. Then list pending files:

```sh
bun run wrangler d1 migrations list DB --config wrangler.preview-migrations.jsonc --remote
bun run wrangler d1 migrations list DB --config wrangler.jsonc --env staging --remote
```

Only after explicit approval of the exact target and reviewed files:

```sh
bun run wrangler d1 migrations apply DB --config wrangler.preview-migrations.jsonc --remote
bun run wrangler d1 migrations apply DB --config wrangler.jsonc --env staging --remote
```

Verify the pending list again and inspect both migration records and schema:

```sh
bun run wrangler d1 execute DB --config wrangler.preview-migrations.jsonc --remote --command "SELECT name FROM d1_migrations ORDER BY name"
bun run wrangler d1 execute DB --config wrangler.preview-migrations.jsonc --remote --command "SELECT type, name FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name"
bun run wrangler d1 execute DB --config wrangler.jsonc --env staging --remote --command "SELECT name FROM d1_migrations ORDER BY name"
bun run wrangler d1 execute DB --config wrangler.jsonc --env staging --remote --command "SELECT type, name FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name"
```

Compare against the reviewed files and expected schema, including triggers.
Wrangler may leave earlier successful migrations applied when a subsequent
migration fails; inspect the target and history before retrying. Never edit an
already-applied migration. Prefer compatible forward corrective migrations.

## Proposed deterministic seed

Generate and inspect the SQL locally, using a new operator-owned file. The
insert is a no-op when the version already exists; **always verify afterward**
because an existing version with different content must be treated as failure.

```sh
SEED_SQL="$(mktemp /tmp/opencode/vellora-catalog-v1-XXXXXX.sql)"
bun run scripts/export-seed-sql.ts > "$SEED_SQL"
bun run wrangler d1 execute DB --config wrangler.preview-migrations.jsonc --remote --file "$SEED_SQL"
bun run wrangler d1 execute DB --config wrangler.jsonc --env staging --remote --file "$SEED_SQL"
```

Run the following separately against Preview and staging:

```sh
bun run wrangler d1 execute DB --config wrangler.preview-migrations.jsonc --remote --command "SELECT version, payload_schema_version, content_hash, length(CAST(content AS BLOB)) AS bytes FROM catalog_templates WHERE version = 'catalog-v1'"
bun run wrangler d1 execute DB --config wrangler.jsonc --env staging --remote --command "SELECT version, payload_schema_version, content_hash, length(CAST(content AS BLOB)) AS bytes FROM catalog_templates WHERE version = 'catalog-v1'"
```

Expect version `catalog-v1`, schema version `1`, 33985 bytes, and hash
`407784a8f770d602ddb8ca8d4258145860458419b9de33780f19c3dfe4f9f326`.
The hash column is a stored value, not independent proof of content; export
the content safely and independently recompute its UTF-8 SHA-256 if checking
actual bytes. Do not seed production during D05.

## Recovery and smoke

Before migration, assess D1 Time Travel availability and retention for the
actual plan, capture the recovery bookmark and decide who can approve recovery.
Restore overwrites the same database and interrupts queries; Worker rollback
does not undo D1. Prefer expand/contract and forward fixes compatible with the
currently deployed Worker. No restore is authorized here; a full remote restore
drill is deferred until before public release.

After migration, seed and separately approved deployment, Access smoke checks
`/api/readiness` without exposing SQL, IDs or provider errors. The route is
disabled in production and requires external Access protection in Preview and
staging; never expose it publicly. Its query checks the required table names,
payload version and actual bounded template hash; it is not a full schema audit
or proof of isolation. The separately approved direct D1 isolation test and
exact-marker cleanup passed as recorded in `progress.md`; this does not verify
the Preview Worker binding. Any repetition or runtime test requires its own
review and approval. Do not touch production or shared customer data.
