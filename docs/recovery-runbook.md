# Recovery and release readiness

Status: planning document, not authorization to restore, deploy, delete,
provision, change billing or contact customers. Vellora is a sandbox-only demo.
The isolated synthetic D1 Time Travel drill is recorded in `progress.md`; it
does not validate recovery of a deployed application or its other services.

## Before a public release

1. Assign an operator and a decision-maker, contact method, maintenance window,
   incident owner and explicit acceptable data-loss and recovery-time objectives.
   No production RTO or RPO has been established by the synthetic drill.
2. Inventory the account, exact Worker and version IDs, environment-specific
   D1/KV/R2/queues and their bindings, Access policies, domain routing, secrets
   by name and owner (never values), external provider accounts, current schema,
   approved migrations and source/artifact provenance. Identify dependencies
   not yet implemented and update this plan as they are introduced.
3. Review tested backup and recovery options and data-retention windows for
   each store, the latest recoverable point, restore target, credentials,
   isolation, costs and quotas. Document whether each resource can be
   reconstructed, independently restored or must be reconciled. A code
   rollback does not restore data, reverse a payment or undo a sent message.
4. Review the current and previous application versions against the current
   and planned schema. Use expand/contract migrations; verify migration
   readiness independently and establish a forward-fix path. Never assume an
   old Worker can use a newer schema.
5. Run separately authorized exercises in isolated non-production resources
   that represent deployed application dependencies. Capture actual elapsed
   times, recovery-point data loss, checks, unexpected behavior and follow-up
   owners. Test the exact approved rollback and roll-forward procedure; do not
   claim a release-ready recovery capability from the synthetic D1 test alone.
6. Verify access, abuse protection, CI and deployment provenance, sandbox-only
   payments, demo-only email and reconciliation procedures before requesting a
   separate public release approval.

## Incident procedure

1. **Contain and record.** Record the incident, time, symptoms, known impact,
   current deployment and state changes. Avoid exposing credentials or real
   personal data. Stop unsafe work using an explicitly approved control; do not
   disable Access, change staging activation, delete resources, restore data or
   deploy without the necessary authorization.
2. **Inspect before acting.** Independently verify account, environment,
   target resource IDs and ownership, current Worker version, application SHA,
   bindings, migration state, relevant provider state and available recovery
   points. On timeout, failed smoke or ambiguous deployment, inspect the actual
   state before retrying. Do not infer success or automatically roll back.
3. **Choose and approve a scoped plan.** Record the exact target, operation,
   expected effect and data loss, dependencies, verification, rollback or
   roll-forward options and operator. Obtain explicit approval, particularly
   for destructive restores or paid resources. Never point non-production
   processes at production or copy credentials between environments.
4. **Execute and verify.** Apply only the approved operation. Check deployment
   identity, protected access, readiness and representative synthetic flows;
   verify D1 state and cross-resource consistency as appropriate. Reconcile
   provider-authoritative payment state, duplicate jobs and outstanding work
   rather than fulfilling from a redirect. Do not send unrestricted email.
5. **Close and learn.** Record actual scope, loss window, duration, observed
   results, unresolved inconsistencies and owners. Preserve audit evidence
   without secrets. Make any resource cleanup a separately authorized action.

## Resource-specific recovery questions

| Resource | Required decision and verification |
| --- | --- |
| Worker and assets | Identify the approved version, source SHA, compatible schema and exact target; verify Access and smoke after any separately approved rollback or redeployment. |
| D1 | Confirm the exact database UUID and recoverable bookmark. Time Travel restores in place; independently verify schema, data and application compatibility, and account for lost later writes. Never restore a shared database as a convenience. |
| KV and R2 | Determine whether data can be recreated or needs independent recovery. Reconcile object versions, indexes and references; restoring D1 does not restore them. |
| Queues, Cron and outbox | Establish ownership, pause/resume authorization, replay and deduplication rules; reconcile events across the chosen recovery point before resuming processing. |
| Stripe sandbox | Reconcile D1 with authoritative provider payment and refund state; use idempotent event handling. Never introduce live credentials or real charges. |
| Demo email | Keep delivery restricted to the approved demo behavior; account for already emitted messages and replay-safe deduplication. No arbitrary recipients. |
| Access and credentials | Confirm exact hosts and policies; keep secrets scoped, avoid displaying or transferring them between environments, and rotate exposed credentials through a separately approved procedure. |

Until a resource or integration exists, its row is a future requirement, not a
claim that a recovery mechanism has been implemented or tested.
