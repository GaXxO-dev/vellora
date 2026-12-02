# ADR 0012: Guest identity across Astro and Hono

Status: accepted architectural decision — 2026-12-01; implementation and verification pending.

## Context

Phase 0 routes API requests to Hono separately from the Astro pipeline. Astro middleware and session context are not automatically shared with Hono. The Phase 0 endpoints are a non-production routing smoke, not an identity or security implementation.

## Decision

- Use Better Auth for future authenticated identities and sessions. D1 is the intended authoritative store for auth, guest identity and application state.
- For guests, issue a cryptographically random, high-entropy opaque credential on the server. Store only its hash in a D1 guest record associated with a workspace and guest owner. Both SSR and Hono independently validate and resolve it against D1; a client-supplied workspace ID or role never grants authority.
- Reject malformed, unknown, expired and revoked credentials and inactive workspaces. Define bounded expiry and revocation and rotate/revoke at login, logout and privilege/role transitions as appropriate, with race-safe, failure-safe handling. Do not log raw credentials.
- Carry the credential in a host-only HttpOnly Secure SameSite=Lax cookie for HTTPS, with appropriately scoped path and expiry; explicitly isolate any local HTTP exception. Validate origins and use CSRF protection for cookie-authenticated mutations. Webhooks use their own signature verification.
- Enforce actor, membership and resource ownership in every scoped operation. Merge carts only after validating both owners in the same authorized workspace; make the merge atomic, replay-safe and concurrency-aware. Never merge across workspaces.
- Astro Sessions/KV may contain temporary UI hints only. They are not shared with Hono and cannot authorize requests or serve as the source of truth.

## Consequences and verification

This supersedes ADR 0011's shared Astro Session round-trip blocker: a shared Astro session is not required. The future D1-backed identity resolution and its security controls are still unimplemented and remain gates before guest/cart mutations or public demo release. Verify installed Better Auth and Workers APIs before implementation. Test SSR and Hono resolution, cookie attributes, invalid/expired/revoked tokens, rotation/logout races, CSRF/origin rejection, workspace and ownership denial, and merge replay, concurrency and rollback in workerd and browser flows. No remote action is authorized by this decision.
