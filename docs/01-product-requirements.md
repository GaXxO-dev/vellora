# Vellora — Product requirements

Status: baseline for implementation · 2026-12-01

## Vision and boundaries
A deployable, usable furniture and home decoration store demonstrating fullstack engineering, with a public storefront, customer account and isolated interactive administration. It is not a real merchant: no money, real shipping, tax filings or unrestricted email delivery. All checkout surfaces must clearly state this. Use synthetic customer data, EUR and Spanish storefront copy by default; technical identifiers and documentation in English. The brand name is Vellora (repository slug: vellora). Build a distinctive furniture and decoration identity, not a generic UI template. Imagery, typography, logo and final visual identity remain open; see docs/brand-direction.md. Mobile-first, responsive, keyboard accessible; aim for WCAG 2.2 AA, not a claim of certification.

## Personas and journeys
- Visitor: discover collections, filter by room/material/color/price, inspect photos and dimensions, select variant, add to cart, adjust quantity, start sandbox checkout.
- Customer: register/sign in or use a demo identity, manage own profile and addresses, see only own order history and simulated shipment status.
- Demo administrator: enter a private, expiring workspace, change a product, upload a bounded image, adjust stock, inspect orders and simulate fulfillment/refund. Never access other workspaces or real infrastructure.
- Maintainer: seed reproducible data, inspect logs, deploy approved changes, recover and clean expired demo data.

## Requirements and acceptance criteria
| ID | Priority | Requirement | Acceptance criteria |
|---|---|---|---|
| P01 | Must | Homepage, navigation, categories and collections | Responsive, real seeded data, accessible navigation, empty/error states. |
| P02 | Must | Catalog search and faceted filters | URL encodes filters/sort/page; back/forward works; invalid inputs rejected or normalized; only published products visible; stable pagination with tie-breaker. |
| P03 | Must | Product detail and variants | Unique slug, photos/alt text, dimensions, materials, variant SKU, price, availability; selection updates correct purchasable SKU. |
| P04 | Must | Persistent cart | Guest adds/updates/removes; refresh persists; quantities bounded; server totals; login merges only verified guest and customer carts in the same authorized workspace atomically and replay safely, with concurrency conflicts handled; invalid stock produces understandable feedback. |
| P05 | Must | Authentication and guest identity | Future Better Auth handles login/logout/register; a server-issued random opaque guest credential resolves to an active D1 record and authorized workspace, never to a client-asserted workspace. Reject malformed, unknown, expired and revoked credentials; rotate/revoke at identity transitions, enforce secure cookies and CSRF/origin protection, and verify ownership. Demo access needs no personal data; login cannot elevate role. |
| P06 | Must | Sandbox checkout | Server calculates item amounts, currency and shipping; reserves stock; Stripe test Checkout redirects; success page shows pending until verified payment; cancellation/expiry reconciles; no live credentials. |
| P07 | Must | Inventory | Per-SKU on-hand/reserved/available counts; no negative values or overselling under simultaneous checkouts; traceable movements; abandoned reservations released exactly once. |
| P08 | Must | Orders | Immutable item and address snapshots; separate order/payment/fulfillment states; customer only sees own orders; status history is auditable. |
| P09 | Must | Admin catalog | Workspace-scoped create/update/archive; variant and image management; validation; destructive actions confirmed; base seed immutable to public users. |
| P10 | Must | Admin orders and stock | Adjust stock with reason, display low stock, simulate fulfillment, cancellation and authorized sandbox refunds; invalid transitions rejected. |
| P11 | Must | Email and jobs | Queue jobs idempotent; isolated demo inbox; no arbitrary email delivery; real Cloudflare email adapter separately testable with allowlisted addresses. |
| P12 | Must | Public demo isolation | New demo identity cannot read/write another workspace; TTL cleanup never removes active work or shared seed; bounded workspace creation, uploads and checkout attempts. |
| P13 | Must | Operational quality | All gates pass; migrations and seeds work from empty local DB; documented deployment/rollback, smoke tests and demo limitations. |
| P14 | Should | Favorites and saved addresses | Ownership enforced; no cross-user leakage; guest prompts or local temporary state. |
| P15 | Should | Discount codes | Server validates applicability, expiry and limits; snapshots applied discounts; no client-supplied amounts. |
| P16 | Should | Search with FTS5 | Search matches published workspace catalog, handles malformed syntax, parameterizes values, has index maintenance tests. |
| P17 | Should | Admin dashboard | Real scoped counts, inventory alerts and sandbox sales totals; labeled simulated amounts. |
| P18 | Could | Product reviews, comparison, i18n | Add only after core flow meets gates. |

## Business defaults (proposed, configurable)
- Single currency EUR; prices integer cents. Display demo tax-inclusive prices; use a fixed, clearly simulated shipping policy, no live tax integration. Keep calculation and Stripe totals identical. No actual payment, carrier integration or shipment.
- Single warehouse per workspace; reserve at checkout, not add-to-cart. Card payments only initially; Checkout expiry target 30 minutes subject to provider constraints. Quantity max 99 per line, bounded cart length and checkout rate.
- Seed 24–40 products, at least 6 categories, multiple finishes and realistic SKUs; use licensed assets, provenance record, deterministic seed. No hotlinked third-party photos.
- Public demo: per-visitor workspace including its customer/admin actors and seeded inventory; users can switch roles through an explicit demo entry flow without a shared admin password. Keep admin actions workspace-bound. Real maintainer role is separate and not publicly obtainable. TTL proposed 24h inactivity with bounded extension and safe cleanup; verify storage/cost.
- Guest browsing may use immutable base catalog; create a workspace before first mutable action. Demo admin modifications affect only that workspace. Checkout and admin operate on same workspace for demonstrable end-to-end flows.
- These identity and security controls are future release requirements, not capabilities of the Phase 0 non-production smoke. Astro Sessions are optional temporary hints and do not provide Hono identity or authorization; D1 is the intended authority.

## UX and routes
Public `/`, `/catalogo`, `/categorias/[slug]`, `/colecciones/[slug]`, `/producto/[slug]`, `/carrito`, `/checkout/success`, `/checkout/cancel`; auth `/auth/*`; account `/cuenta`, `/cuenta/pedidos/[id]`; admin `/admin`, `/admin/productos`, `/admin/inventario`, `/admin/pedidos`, `/admin/media`. Keep URL design stable or document redirects. Catalog and filters should work with ordinary links/forms; enhance cart with typed browser requests. All interactive controls have loading, disabled, error and success states; use status announcements and focus management. Editorial warm/minimal aesthetic, semantic tokens, self-hosted fonts; design approval before large UI work.

## Definition of release
A reviewer can start a clean workspace, browse/filter, purchase with Stripe test card, see confirmed order from a signed webhook, see matching stock in admin, and simulate fulfillment. A second workspace cannot access any first-workspace data. All checks and critical E2E pass, no live key or unrestricted mail, docs and screenshots reflect actual capabilities. Out of scope: live payments, real logistics, marketplaces, multi-warehouse, external ERP, real tax/legal compliance claims.

## Delivery and navigation acceptance criteria
- Vellora uses Astro View Transitions with reduced-motion support, keyboard focus, reliable back/forward and no double submissions; navigation retains server-authoritative cart/account state.
- Every feature is previewable after approved CI setup; local/CI, preview, staging and public demo remain separated. Stripe stays fake or sandbox only. Gitmoji is the repository commit convention. See deployment, Git and navigation documents for acceptance gates.
