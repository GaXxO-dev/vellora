# D1 recovery drill — proposed isolated remote exercise

Status: one owner-authorized synthetic remote drill passed on 2026-12-04; see
`progress.md` for the target ID, evidence and limitations. The historical plan
below does not authorize another creation, write, restoration, deletion,
deployment or billing change. The earlier local synthetic SQLite backup
exercise is also recorded in `progress.md`.

## Safety boundary

- Use one newly created, uniquely named D1 database in the approved account,
  dedicated exclusively to this drill and containing synthetic data only. It
  must not be bound to any Worker or share an ID with Preview, staging or
  production. Never restore an existing environment database.
- Stay on Workers Free; do not enable billing, upgrade or provision paid
  services. On 2026-12-04 the read-only inventory returned five D1 databases.
  Official documentation lists a Free maximum of 10 databases, 500 MB per
  database, 5 GB total storage, 5 million rows read and 100,000 rows written
  per day. Counts and usage can change; verify current inventory, available
  quota and account before creation. If evidence is insufficient, stop.
- Cloudflare documents seven-day Time Travel retention on Free and describes
  restoration as a destructive, in-place operation. It can cancel in-flight
  queries. The drill must use only the new database ID, never a name or
  binding that could resolve to an existing environment. Wrangler 4.170.0
  identifies both `d1 time-travel info` and `restore` as remote commands.
- Do not delete the drill database or other resources as part of this plan.
  Record ownership and disposition; cleanup requires a separate explicit
  decision. Preserve other files, resources and credentials. Do not copy real
  data or log credentials.

## Proposed sequence after specific approval

1. Recheck account identity, Free quotas and inventory; generate a unique
   `vellora-recovery-drill-<random>` name and verify its absence. Create only
   this one D1 database, record the returned immutable ID, and independently
   verify its account, name and ID. Abort on any ambiguity.
2. Verify that no Worker references the new ID. Record the exact reviewed
   migration files and hashes. Apply migrations 0000–0005 to the new database
   only, using an explicit temporary configuration whose DB ID matches the
   independently verified target. No shared database or migration evidence
   variable is modified.
3. Insert a bounded synthetic catalog-template fixture and workspace. Verify
   their exact contents, schema and relevant constraints. Record a Time Travel
   bookmark returned for the target after these writes, and verify that it is
   usable for this database before mutation. If bookmark timing or consistency
   is ambiguous, inspect and stop rather than assuming it includes the data.
4. Change only synthetic rows in that dedicated database and add a second
   synthetic marker. Verify the changed state. Recheck the target ID and
   bookmark immediately before one restore to the recorded bookmark. Record
   provider output and the returned previous bookmark without performing an
   automatic undo. Stop and inspect if the result is ambiguous.
5. Verify the original synthetic fixture and schema are restored and the later
   changes are absent. Check foreign keys and selected immutable-template
   constraints where supported, migration history and a real D1 query. Record
   times, target IDs, SQL and migration hashes, evidence and any gaps. A
   successful database-only drill does not prove Worker rollback, recovery of
   KV/R2/queues/payments, production readiness, or a production RTO/RPO.

Do not bind the database to a Worker or perform an end-to-end remote application
test without separate review. Do not retry destructive operations, restore a
second time, reset an environment or clean up resources after an ambiguous
result without a specific decision.

## References

- https://developers.cloudflare.com/d1/reference/time-travel/
- https://developers.cloudflare.com/d1/platform/limits/
- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/d1/wrangler-commands/
