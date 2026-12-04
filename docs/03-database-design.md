# Database design — SQLite / D1

Phase 1 local work introduces a versioned `catalog_templates` snapshot in
addition to the normalized workspace tables. The JSON is canonically serialized,
SHA-256 hashed and bounded to 256 KiB. Triggers reject update, delete and
replacement of an existing version. These are application-level safeguards,
not provider access control. The snapshot is a provisioning template, not the
Phase 3 public read model. Phase 2 owns workspace provisioning and identity.
No authenticated context or guest mutation is implemented by this schema.
Mutable entity IDs use canonical lowercase UUIDs. Migration 0004 bounds UTC
timestamps to 8,640,000,000,000,000 ms, EUR minor units to
9,007,199,254,740,991, and stock, dimensions and image ordering to signed
32-bit maxima; existing lower-bound and integer checks continue to apply.
The migration rejects incompatible existing rows rather than rewriting them.
Migration 0005 rejects legacy invalid catalog keys and category cycles before
installing insert-cycle and text-storage/NUL key guards. It aborts rather than
repairing incompatible data. The recursive legacy scan has not been benchmarked
for very large or deep category hierarchies. Reparent categories in an order
that does not create an intermediate cycle.

Logical design, not an applied migration. Validate SQL and Drizzle mappings on workerd before use. Use plural domain tables; retain Better Auth generated table/column names. UUIDs or ULIDs as text; UTC integer timestamps (choose milliseconds consistently), EUR minor units integer; booleans integer with checks. FK constraints, NOT NULL, uniqueness, CHECK constraints and indexes belong in migrations, not only TypeScript. Use composite scoped keys/FKs where practical to prevent cross-workspace references.

## Relationships
```mermaid
erDiagram
  WORKSPACES ||--o{ WORKSPACE_MEMBERS : contains
  USER ||--o{ WORKSPACE_MEMBERS : joins
  WORKSPACES ||--o{ PRODUCTS : owns
  PRODUCTS ||--o{ VARIANTS : has
  VARIANTS ||--|| INVENTORY : tracks
  VARIANTS ||--o{ INVENTORY_MOVEMENTS : logs
  WORKSPACES ||--o{ CARTS : owns
  CARTS ||--o{ CART_ITEMS : contains
  VARIANTS ||--o{ CART_ITEMS : references
  WORKSPACES ||--o{ ORDERS : owns
  ORDERS ||--o{ ORDER_ITEMS : snapshots
  ORDERS ||--o{ INVENTORY_RESERVATIONS : holds
  ORDERS ||--o{ CHECKOUT_ATTEMPTS : initiates
  ORDERS ||--o{ PAYMENTS : receives
  PAYMENTS ||--o{ REFUNDS : refunds
  ORDERS ||--o{ SHIPMENTS : fulfills
```

## Tables and key constraints
All mutable commerce tables are workspace-scoped (W = workspace_id NOT NULL). Seed template is separate, immutable to public actors; copy on workspace creation with a version marker and bounded provisioning. Auth users are global but membership links to workspace. No unscoped query in public/demo repository functions.

| Table | Columns beyond id / timestamps | Constraints and indexes |
|---|---|---|
| workspaces | seed_version, status, expires_at, last_active_at | index status/expires_at; active/provisioning/expired/deleting |
| workspace_members | W, user_id, role | unique W/user; role customer/demo_admin; maintainers separately controlled |
| guest_sessions | W, token_hash, expires_at, revoked_at | unique token_hash; server-generated cryptographically random opaque token, hash only; reject expired/revoked records and inactive workspaces |
| user, session, account, verification | generated Better Auth schema | regenerate from installed version; review before migration |
| products | W, slug, name, description, status, room, style, dimensions summary | unique W/slug; W/status/slug; draft/published/archived |
| product_variants | W, product_id, sku, title, price_cents, currency, weight_g, width_mm, height_mm, depth_mm, active | unique W/sku; price >= 0; dimensions positive when present; W/product/active |
| categories | W, slug, name, parent_id nullable | unique W/slug; prevent hierarchy cycles |
| collections | W, slug, title, description | unique W/slug |
| product_categories, product_collections | W, product_id, category_id or collection_id | composite unique; reverse lookup index |
| attributes, attribute_values | W, code/name, attribute_id for value | unique W/code and W/attribute/value |
| variant_attributes | W, variant_id, attribute_id, value_id | unique W/variant/attribute; FK verifies value belongs to attribute |
| product_images | W, product_id, variant_id nullable, object_key, alt, sort_order, width, height | unique W/object_key as appropriate; index W/product/sort |
| inventory | W, variant_id, on_hand, reserved | unique W/variant; CHECK on_hand >= reserved AND reserved >= 0 |
| inventory_movements | W, variant_id, delta_on_hand, delta_reserved, kind, reason, operation_key, actor_id, order_id nullable | unique W/operation_key/variant/kind; immutable |
| carts | W, user_id nullable, guest_session_id nullable, status, revision, expires_at | one active cart per owner (partial unique indexes); exactly one owner; index W/status/expires |
| cart_items | W, cart_id, variant_id, quantity | unique W/cart/variant; CHECK quantity BETWEEN 1 AND 99 |
| addresses | W, user_id, label, name, address fields | index W/user; synthetic data recommended |
| wishlists, wishlist_items | W, user_id or wishlist_id, variant_id | unique W/user and W/list/variant |
| orders | W, user_id nullable, guest_session_id nullable, order_number, currency, subtotal_cents, discount_cents, shipping_cents, tax_cents, total_cents, status, payment_status, fulfillment_status, shipping_snapshot_json | unique W/order_number; checks nonnegative and total arithmetic; W/user/created_at; immutable commercial snapshot |
| order_items | W, order_id, variant_id nullable, sku_snapshot, name_snapshot, attributes_snapshot_json, unit_price_cents, quantity, line_total_cents | quantity positive; snapshot survives archival; index W/order |
| inventory_reservations | W, order_id, variant_id, quantity, status, expires_at | unique W/order/variant; positive qty; held/consumed/released; index W/status/expires |
| checkout_attempts | W, order_id, cart_revision, request_key, stripe_session_id nullable, state, expires_at | unique W/request_key; unique stripe_session_id when present; index state/expires |
| payments | W, order_id, provider_payment_id, amount_cents, currency, status | unique provider_payment_id; W/order |
| refunds | W, payment_id, provider_refund_id nullable, request_key, amount_cents, status | unique provider_refund_id and W/request_key; positive amount; cumulative refund cap enforced atomically |
| webhook_events | provider, event_id, account_ref, object_id, event_type, status, attempts, last_error, received_at | unique provider/account_ref/event_id; minimal payload or bounded retention; workspace resolved from trusted provider mapping |
| order_status_history | W, order_id, dimension, from_state, to_state, operation_key, actor_id | unique W/order/dimension/operation_key; immutable |
| shipping_methods | W, code, name, amount_cents, active | unique W/code; nonnegative |
| shipments | W, order_id, simulated_tracking, status | index W/order; no carrier integration |
| discounts, discount_redemptions | W, code/rule/limits/expiry or order_id/discount_id | unique W/code; unique W/order/discount; atomic limits; phase 2 |
| outbox_events | W, type, dedupe_key, payload_json, status, attempts, next_attempt_at, lease_until | unique W/dedupe_key; status/next_attempt index; minimized payload |
| demo_mail | W, recipient_user_id, subject, body, dedupe_key | unique W/dedupe_key; scoped access, retention, no reset tokens exposed outside owner |
| audit_logs | W, actor_id, action, entity_type/id, request_id, sanitized metadata | W/created_at; append-only; retention |

## Guest ownership and identity transitions
This is a future design, not an applied schema or implemented security control. D1 is authoritative: resolve each presented guest credential through its hash and active record to its workspace and guest owner; validate membership and ownership for authenticated actors. Never use an Astro Session hint or a client-supplied workspace as authority. Keep raw tokens out of storage and logs. Implement bounded expiry, revocation and replacement on identity transitions with race-safe semantics; existing carts must remain associated with the validated owner or be explicitly transferred.

Merge guest and authenticated carts only after validating both owners and authorization in the same workspace. Use an atomic, replay-safe operation with revision/conflict handling, and ensure credential rotation/revocation cannot grant access or duplicate quantities under concurrent requests. Reject cross-workspace or expired/revoked credentials; test rollback, retry and concurrent merges in workerd before use.

## Inventory invariants and atomic operation design
available = on_hand - reserved. Reservation: reserved += q; paid: reserved -= q and on_hand -= q; release: reserved -= q; restock: on_hand += q with explicit reason. Every change records movement. A cart is not a reservation. Adjustments cannot lower on_hand below reserved. Do not rely on read-then-write, or on `UPDATE ... WHERE available >= q` alone: a zero-row update is not a SQL error and will not abort a D1 batch.

Proposed implementation spike: a reservation INSERT trigger updates inventory using a conditional UPDATE and raises ABORT when `changes() != 1`; enforce scope/quantity and uniqueness. A status-transition trigger validates old/new state and updates inventory + movement exactly once, rejecting unsupported transitions. Use D1 `batch()` for order snapshot + all reservation inserts + attempt creation, so a failed insert or trigger abort rolls back the entire batch. An alternative explicit SQL guard statement that forces a constraint failure is acceptable only if integration-tested. Keep triggers in reviewed SQL migrations and document Drizzle's handling; do not assume interactive transactions. Test two simultaneous buyers for last unit, multi-line partial failure, replay of paid/expired events, cart revision conflict, stock adjustments and rollback. Always use primary/consistent reads for correctness-sensitive workflows. Do not enable read replicas until a consistency plan is tested.

## States and recovery
- Order pending -> confirmed -> completed, pending -> cancelled; paid cancellation requires explicit refund/reconciliation; exceptions recorded, not silently coerced.
- Payment pending -> paid/failed, paid -> partially_refunded/refunded (provider state authoritative); refund pending/failed independent. Payment confirmation must compare provider amount/currency/session and update local state only once.
- Fulfillment unfulfilled -> processing -> shipped -> delivered; returned after shipment/delivery; simulated only. Payment gate before dispatch.
- Reservation held -> consumed or released, terminal. Late paid event after release is an anomaly requiring reconciliation/refund, never negative inventory.
- Checkout attempt creating -> open -> paid/expired/failed; ambiguous provider failures remain recoverable. Retry same Stripe idempotency key before creating a new attempt; guard one active attempt per cart revision or explicit cancellation. Cron verifies provider status before releasing held stock.
- Webhook receipt, domain transition, reservation changes, payment, history and outbox insert atomic where possible. Unique event ID alone is insufficient for duplicate business transitions. Queue handlers use operation keys and delivery dedupe; external email exactly-once cannot be guaranteed, so use provider idempotency if available or document at-least-once risk.

## Search and pagination
Start with parameterized catalog queries, normalized facet values, indexes on workspace/status/category/price, stable sort with id tie-breaker. Facets reflect eligible published items. FTS5 optional after baseline: maintain scoped indexed content via tested triggers or explicit writes; sanitize match expressions and bind parameters. Inspect EXPLAIN QUERY PLAN and D1 rows_read. Limit page size and filter counts.

## Migrations and seeds
Drizzle Kit generates versioned SQLite SQL into one directory; configure Wrangler migrations_dir and apply with Wrangler local first. Handwritten triggers and FTS SQL remain in ordered migration history. Test empty DB -> migrate -> seed -> migrate on fixture. Never use schema push against remote. Explicit approval for remote migrations and destructive commands. Seed deterministic IDs/images, separate immutable template and workspace copies; no real PII or secrets. Cleanup uses workspace status/lease, only terminal or reconciled checkout attempts, deletes bounded batches with FK order, removes R2 data safely and preserves minimal audit as needed. Backups and restore drill before public demo. Retention and quotas set in bootstrap; no blanket reset of active workspace.
