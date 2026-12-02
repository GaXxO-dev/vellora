# ADR 0011: Phase 0 toolchain and Cloudflare test plugin

Status: accepted toolchain; session interpretation superseded by ADR 0012 — 2026-12-01

Use Bun 1.3.13 as the package manager and Node 26.13.1 for CI tooling, with
Cloudflare workerd as the application runtime. Pin direct dependencies and
commit `bun.lock` only with separate owner approval. Workers integration uses
`@cloudflare/vitest-plugin` 1.10.2, `cloudflareTest()` and Vitest 5.1.2.
Generate Worker types with Wrangler instead of adding `@cloudflare/workers-types`.

The owner expressly approved prerelease transitive dependencies required by
stable Cloudflare packages, as well as Astro's existing `get-tsconfig`
5.0.0-beta.6 and optional WASM `@emnapi` 2.0.0-beta.2 dependencies. The
Cloudflare tree includes Miniflare 5.20261129.0-beta and 5.20261123.1-beta,
unenv 2.0.0-rc.24, youch 4.1.0-beta.10 and web-streams-polyfill
4.0.0-beta.3. Direct dependencies remain stable. Reassess these exceptions
when compatible stable replacements are released.

`trustedDependencies` is explicitly empty. No dependency lifecycle scripts
are authorized by the project; `esbuild` and `workerd` publish postinstall
scripts, which must be reviewed before any trust change. A clean frozen
installation was successful with this policy. Verify platform-specific
executables and the entire test suite rather than assuming this is sufficient.

At the time of this decision, the Astro adapter inserted `SESSION` and `IMAGES`
into its generated Wrangler configuration. The subsequent stabilization uses
`imageService: "compile"`; the inspected builds no longer insert `IMAGES`.
`SESSION` is still generated without remote resource IDs, so real environment
isolation remains unverified and remote deployment is not authorized.

ADR 0012 supersedes the earlier requirement to share Astro Session with Hono.
Astro middleware and session context do not automatically wrap Hono routes;
ordinary cookie interoperability is tested independently. No private Astro
session internals or catch-all fallback are used.
