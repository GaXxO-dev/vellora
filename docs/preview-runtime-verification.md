# Preview runtime verification — D05 gate

The three requirements below were met for one Preview deployment on
2026-12-04. See `progress.md` for deployment and binding identifiers,
owner-reported authenticated results and the remaining evidence limits. The
historical plan below does not independently authorize future operations.

The owner agreed to require all three forms of evidence below before considering
D05 closed. This is a plan, not authorization for a deployment, remote write,
credential change, commit or push. No new public routes or remote resources are
approved by this document.

## Required evidence

1. Identify the exact deployed Worker Preview, source revision and generated
   artifact. Independently inspect its effective `DB` and `SESSION` bindings
   and compare them to the approved Preview D1 and KV IDs, as well as the
   staging IDs. A source configuration alone is not sufficient. If effective
   Preview binding metadata cannot be obtained, stop and agree on an alternative.
2. Verify Access denial without credentials and authenticated
   `/api/readiness` success on the exact Preview origin. This route actually
   queries D1, but the identical seed in Preview and staging means success does
   not identify the database; correlate it with the independently verified
   effective binding. Do not send staging service credentials to Preview.
3. Verify that the deployed Preview Worker reads a bounded, synthetic marker
   from its effective `SESSION` KV. Combine the runtime result with the binding
   evidence and administrative cross-namespace isolation test; do not claim
   hardware isolation or general consistency from this single check.

## Candidate implementation and safety boundaries

The currently deployed Preview predates the D1 readiness route. The existing
session smoke is test-only and cannot establish remote Preview KV access.
Investigate a minimal, separately reviewed Preview verification build with a
read-only KV probe whose fresh UUIDv4 marker is fixed at build time. The probe must return only a bounded success or
failure status, accept no caller-provided key or target, avoid credentials and
provider errors, and be protected externally by the already verified Preview
Access policy. It must be absent or fail closed for production and staging and
not make guest session or identity claims. Do not weaken existing test-only
guards. The local candidate requires an absolute expiry no more than one hour
after build time and returns 404 after that time, even at an older deployment
URL. This limits the probe's active lifetime without deleting a Preview or
deploying again; it does not remove the code from deployment history. Its
synthetic marker still needs separately approved narrow cleanup or expiry.
Do not deploy an unreviewed probe.

Before any deployment, verify the installed Cloudflare/Astro behavior, exact
Preview name and parent, effective binding inspection method, artifact and
source provenance, Access behavior, least-privilege operator credentials,
Workers/KV/D1 Free quotas and expected request costs. The existing `vellora`
Preview parent is also designated for future production; Preview-scoped actions
must not deploy, modify or delete the production Worker. Existing workflow
policy expects a reviewed CI-passing SHA; agree on commit, push and CI separately.
Current CI runs `bun run test:e2e`, which exercises an opted-in probe build with
a fresh synthetic ID. It does not publish or approve the exact future remote
artifact. A remote attempt uses a new ID and a time-limited expiry, so its
artifact must be built separately from the reviewed CI-passing SHA and its
source, dependency lock, build settings, marker ID, expiry, generated bindings
and artifact hash must be checked before approval and upload. CI success for
the source alone is not proof of that exact artifact. An expired artifact must
not be reused.
Cloudflare documents automatic deletion of the oldest Preview or Preview
deployment when the corresponding per-Worker or per-Preview limit is reached.
Verify both counts and sufficient headroom before any deployment; stop rather
than trigger automatic deletion. See
https://developers.cloudflare.com/workers/previews/.
Access credentials must not be sent to a caller-controlled origin or to Preview
code unless the specific exposure is independently reviewed and approved.
The installed Wrangler implementation may inherit existing Preview deployment
secrets even when no new secrets are supplied. Do not assume
`--ignore-base-config` clears them. Verify the existing Preview's secret names
and inheritance behavior without revealing values; if unexpected or ambiguous,
stop. Creating a separate Preview also requires approval and does not by itself
prove that it has no inherited base settings.

Wrangler 4.170.0 contains a read-only Preview deployment API call at
`/accounts/{account}/workers/workers/{worker}/previews/{preview}/deployments/{deployment}`.
Its implementation reads the returned deployment's `env`. A separately
approved, filtered read of the existing `pr-1` deployment showed the expected
SESSION namespace and no DB binding. It does not establish that every binding
type or a future deployment will be exposed equivalently; filter output to
approved non-secret fields and stop on incomplete or ambiguous evidence.
The installed `wrangler preview secret list --json` command queries the latest
deployment and passes its environment through a secret-summary function that
outputs names and types, not values. Its help identifies a read-only list
operation. Permissions must still be checked before interpreting results;
never print secret values.
This command alone cannot establish Preview Base contents, binding IDs, Access
coverage or the count of other Preview deployments.

For any marker, specify the exact namespace, unique key, synthetic value, TTL,
write, reads and narrow cleanup in a separate approval request. KV is eventually
consistent, including cached absence; ambiguous results are not success. Stop
on target mismatch, missing evidence, unexpected permissions or failures.
Generate a fresh UUIDv4 for every remote attempt, check that its key is absent
in both Preview and staging namespaces before the write, and never reuse a
previous marker or rely on a cached result to identify the current attempt.
Do not restore databases, delete resources, modify staging or touch production.

Record command results and limitations in `progress.md`. A successful runtime
check does not itself close other outstanding policy or recovery work.
