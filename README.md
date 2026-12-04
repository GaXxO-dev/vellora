# Vellora

Vellora is an in-progress furniture and home decoration ecommerce portfolio, not a real merchant. The storefront defaults to Spanish; documentation and code are in English. No real charges, shipments or unrestricted email are permitted. See [product requirements](docs/01-product-requirements.md) and [brand direction](docs/brand-direction.md).

## Current status

Phase 0 provides two SSR smoke pages, Astro ClientRouter navigation, a Starwind component and a typed Hono API smoke on Cloudflare workerd. GitHub CI and approved Preview and staging bootstrap smoke have run. Phase 1 D01–D04 are complete locally; remote D1 isolation and migration readiness remain pending. It is not a finished store: catalog UI, authentication, guest identity, carts and checkout are future work. See [progress](docs/progress.md) for evidence and limitations.

The stack is Astro SSR, Starwind UI Astro, Tailwind 4, native TypeScript, Hono RPC and Zod on Cloudflare Workers. Local/test D1 and Drizzle are under development; remote D1, Better Auth, R2, Queues and Stripe sandbox remain future work.

[ADR 0012](docs/adr/0012-guest-identity.md) specifies future server-issued opaque guest credentials resolved independently by SSR and Hono against D1. Astro Sessions are optional UI hints, not shared Hono authorization. The current smoke is not an identity or security implementation; guest mutations remain blocked until expiry, revocation/rotation, secure cookies, CSRF/origin checks, ownership and replay-safe scoped cart merge are implemented and tested.

## Local development

Install Bun 1.3.13 using the [official Bun installation instructions](https://bun.com/docs/installation) and use a supported Node version as specified in `package.json` (CI pins Node 26.13.1). Bun is the only package manager; the application runs on workerd, not a forced Bun runtime. Review dependency lifecycle scripts before granting trust. No remote credentials are required for local development.

```sh
bun install --frozen-lockfile
bun run dev
```

Useful local checks:

```sh
bun run check
bun run build
bun run test:e2e
```

The E2E suite requires Playwright's Chromium browser; install it with `bunx playwright install chromium`. `bun run check` includes formatting, lint, Astro Check, unit and Workers tests, commit validation and binding type freshness. See `package.json` for individual scripts and [progress](docs/progress.md) for commands actually verified.

## Environments and safety

Local and CI use local bindings, fake payments and demo mail; local success does not prove remote isolation. The current runtime schema accepts only `EMAIL_MODE=demo` in every environment. Preview requires fake payments; staging and production permit fake or sandbox payments, never live payments. A future allowlisted email adapter requires separate implementation and approval.

Worker Previews and staging require independently identified non-production bindings, scoped credentials, Cloudflare Access and verified isolation before any deployment. Noindex is not access control. Worker Version URLs are not isolated PR previews. The proposed manual B08.2 procedure, approval boundaries, resource costs and cleanup are documented in [environment readiness](docs/environment-readiness.md) and [deployment strategy](docs/deployment-strategy.md). No remote provisioning, migration, deployment or cleanup is authorized by this README.

Future catalog caching must distinguish immutable public base data from workspace-specific data; private account, auth, cart and admin responses must never be shared across users. Caching is not a current catalog feature.

## OpenCode workflow

Read `AGENTS.md`, the relevant numbered documents and `docs/progress.md` before
working. Use the project's agents, skills and narrowly scoped commands described
in [the OpenCode toolkit](docs/04-opencode-toolkit.md). Work in small reviewed
phases; do not commit, push, provision or deploy without explicit approval.

## Git and Gitmoji

Use the Unicode Gitmoji subject convention in
[`docs/git-workflow.md`](docs/git-workflow.md), for example
`✨ (catalog): Add product filters`. The opt-in `commit-msg` hook supplements
CI validation of newly introduced commits and PR titles; human review is still
required. Use `/commit` to propose commit groups before staging or committing.

## Known limitations

- The application is a bootstrap smoke, not an operational ecommerce store.
- Remote D1 resources, migration readiness and isolation remain unverified and
  require separate approval; remote KV marker isolation has not been tested.
- Static assets are public and have separate headers; personalized responses
  remain private and non-cacheable.
- Workers Logs sampling can omit events and may incur costs after deployment.
  Astro's generated SESSION binding and Preview type limitations are described
  in [environment readiness](docs/environment-readiness.md).
