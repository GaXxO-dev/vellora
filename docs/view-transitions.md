# Astro View Transitions — Vellora interaction design

Accepted: use Astro's built-in `ClientRouter` from `astro:transitions` in shared layouts from Phase 0. No additional frontend framework or animation library by default. Astro SSR remains authoritative; routing swaps HTML, not a client state-only SPA. Native cross-document CSS transitions are an alternative if a documented blocker requires an ADR, not a second router to layer on top by default.

## Layout and motion

```astro
---
import { ClientRouter } from 'astro:transitions';
---
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>Vellora</title>
    <ClientRouter fallback="swap" />
  </head>
  <body>
    <slot />
  </body>
</html>
```

Illustrative only; actual layout supplies metadata, theme init and skip link. Verify supported fallback in pinned Astro. Use restrained fade or shared-element transitions with stable unique `transition:name` for catalog product image to PDP; names based on stable product ID and unique in current DOM; disable shared-element on duplicate cards. No motion that obscures a price, focus or confirmation. Start with ~150–250ms design target; respect prefers-reduced-motion including custom CSS. No animation for destructive feedback or essential interaction. Preserve scroll/history and filter URLs. Use `transition:persist` only for justified non-sensitive UI state, never persist stale cart counts, account identity, admin data, form errors or CSRF tokens across auth/workspace changes. Refresh from server/RPC after navigation. Do not persist open modals/drawers by default. Shared layout may keep header visually stable without retaining DOM.

## Script lifecycle

Bundled scripts may execute once rather than every page. For custom code prefer scoped Web Components with idempotent connectedCallback and cleanup in disconnectedCallback, AbortController for listeners/requests, or a single module-level `astro:page-load` handler that rebinds per-page listeners and cleans them before swap. `astro:after-swap` for pre-paint updates only; `astro:before-swap` for disposal if needed. Avoid DOMContentLoaded-only setup, duplicate document listeners, global stale refs, needless `data-astro-rerun`. Do not cancel a server mutation merely because the UI navigated; guard stale responses and re-read canonical state. Inspect Starwind's installed runtime lifecycle; do not double-initialize; verify deferred Server Islands and dynamic content use documented initialization hooks when necessary. ThemeInitScript in shared head per Starwind docs.

Use full-document navigation for checkout redirects to Stripe, logout/account/workspace changes where fresh document is safer, downloads or external links (`data-astro-reload` on relevant internal anchor/form or `window.location.assign` for trusted hosted checkout URL). Use normal links/forms and server fallback when possible; Hono RPC remains mutation API. Preserve security checks, redirect origin validation and cookie semantics with or without ClientRouter. No client-only auth checks. Do not cache personalized HTML across visitors.

## Tests

Phase 0 smoke: two SSR pages, one interactive Starwind control and Hono RPC button; initial load, forward/back, repeated navigation; assert exactly one request per click, component still responds, no console errors and no stale count. Playwright with reducedMotion reduce and JS-disabled basic links (where supported); ensure focus, route announcement/title, keyboard, history, scroll and fallback navigation. In later phases: filters URL/back, product image unique names, variant changes, drawer/dialog keyboard and focus cleanup, cart counter and auth state fresh after logout/merge, admin links, Stripe redirect and return, delayed server islands, rapid repeated navigations and errors. Test no duplicate listeners and no double submissions. Accessibility checks supplement axe with keyboard and manual motion review.

References: https://docs.astro.build/en/guides/view-transitions/ ; https://docs.astro.build/en/reference/modules/astro-transitions/ ; https://starwind.dev/docs/frameworks/astro/ ; https://starwind.dev/docs/runtime/
