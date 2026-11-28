# 0016. Platform catalog, pricing, and inventory operations journey

**Date**: 2026-11-28
**Status**: Accepted

## Summary

This spec defines the platform operations prototype for CareU own catalogue, prices, procurement, and stock. A mock platform reviewer can move from the admin shell into an operations hub, then create a category, set a CareU price, record a supplier receipt, adjust stock, and resolve a low stock alert. Everything runs on mock data in a versioned browser store, so the screens can be approved before any database writes, real authorization, or payment behavior is wired.

## Requirements

**User stories**:

- As a product reviewer, I want to reach catalog, pricing, procurement, and stock screens from the admin area so that I can approve the CareU operations experience before backend wiring.
- As a reviewer checking policy, I want prices, pending commission notes, and stock reasons shown clearly so that the prototype does not imply an unapproved business rule.
- As a reviewer checking role boundaries, I want catalog staff and inventory staff to see different actions so that the prototype rehearses the recorded separation of duties.
- As a developer, I want one mock contract, one store, and one scenario map so that the four work areas stay consistent and need no real backend.

**Acceptance criteria** (the contract, each criterion is independently checkable):

- **AC-1**: A mock platform user can enter from the admin shell and see an operations hub at `/admin/catalog` with summary cards, quick links to the four work areas, an attention list, recent activity, and a visible prototype only label.
- **AC-2**: The category screen shows a parent and child tree with localized names, active and archived states, attributes per category, create and archive actions, and inline errors for a duplicate slug or a missing required attribute.
- **AC-3**: The product and pricing screen lists CareU first party products and variants with SKU, integer BDT price, stock, status, and local media placeholders. It shows one active price per variant and can set a new price only with a reason.
- **AC-4**: Pricing screens mark commission and tax values as illustrative or not applied. They never present an approved commission rate, a tax charge, or a computed refund rule.
- **AC-5**: The procurement screen lists receipts and supports a new receipt with supplier, reference, date, lines, quantity, unit cost, reason, and actor. A duplicate reference fails validation, and a saved receipt increases stock by its line quantities.
- **AC-6**: The inventory screen shows a stock ledger per variant with movements, reasons, actors, resulting balances, and low stock and out of stock states derived from the per variant threshold.
- **AC-7**: A stock adjustment requires a reason and refuses to drive stock below zero. A valid adjustment appends one movement and one activity event, and never writes to a database.
- **AC-8**: A low stock alert can be resolved with a reason. Its status moves from open to resolved, the alert list updates, and the change appears in recent activity.
- **AC-9**: Access follows the role map from spec 0014. Catalog and pricing personas see catalog and price screens, inventory and procurement personas see procurement and stock screens, the super admin sees all screens, and support or finance personas get the no access state. Cross duty actions are blocked in the prototype for every persona except the super admin.
- **AC-10**: Every state changing action appends a visible activity event with actor, action, entity, reason, and timestamp. No action calls an HTTP endpoint, queries Prisma, or writes a real audit record.
- **AC-11**: Every work area can show default, empty, loading, error, validation, success, no access, stale notice with refresh, low stock, out of stock, and pending policy label states. Each state is reachable from the prototype switcher or a scenario query value.
- **AC-12**: Invalid input blocks the simulated write and shows inline errors. A failed action keeps the form open with retry and cancel, and no mock state changes until validation passes.
- **AC-13**: Lists of categories, products, receipts, ledger entries, and alerts use representative fixtures with filters, sorting, and pagination following the moderation queue pattern.
- **AC-14**: Every visible string is available in English and Bangla through next-intl, all money is integer BDT poisha, admin pages are not indexed, and no real auth, database, payment, or inventory behavior is introduced.

## Decision

**Chosen option**: One mock facade under the existing `/admin/catalog` area, with five work surfaces, a versioned Zustand store, zod validation, and strict prototype role separation.

This keeps the four operations in one reviewable journey while preserving the Facade boundary. CareU first party data is the only scope. Real catalog writes, commission rates, and stock transactions stay outside this build and are handled when backend wiring is approved.

**Implementation skills**: `zustand-persist-state` (`local/skills`, `.agents/skills/zustand-persist-state/`) · `nextjs-zustand` (`local/skills`, `.agents/skills/nextjs-zustand/`) · `zod` (`local/skills`, `.agents/skills/zod/`)

## Feature design

**Data model sketch**:

| Entity | Key fields | Relationships and constraints |
|---|---|---|
| Category | `cat_` id, nullable parent id, unique slug, localized name, active flag | Parent and child tree, many attributes, many products |
| CategoryAttribute | `attr_` id, category id, key, localized label, value type, required flag | Belongs to one category |
| CareUProduct | `prod_` id, category id, localized name, status, media placeholder | Belongs to the existing CareU mock shop, has many variants |
| ProductVariant | `var_` id, product id, unique SKU, localized name, stock, threshold, status | One product, one active price, many movements |
| PriceRecord | `price_` id, variant id, amount in poisha, effective date, illustrative note, actor | One variant, one active record, older records kept as superseded |
| SupplierReceipt | `rcpt_` id, unique reference, supplier, date, actor, lines | Many receipt lines, many linked movements |
| StockMovement | `mov_` id, variant id, optional receipt id, signed quantity, reason, actor, resulting balance, timestamp | One variant, optional one receipt |
| LowStockAlert | `alert_` id, variant id, threshold, stock at alert, status, actor | Derived from one variant, open to resolved |
| ActivityEvent | `event_` id, entity type and id, action, actor, reason, timestamp | Ordered history for one subject |

All identifiers are stable, prefixed, and seeded. Category names, attribute names, product names, and movement reasons carry English and Bangla text through the existing localized text helper. There is no Prisma migration in this build.

**State transitions**:

- Category: active to archived.
- Product: draft to active to inactive.
- Variant: active to inactive.
- Price record: active to superseded when a new price is set.
- Low stock alert: open to resolved. No transition back to open is needed in this prototype.

**Route and action surface**:

| Route or action | Kind | Key inputs | Key outputs | Prototype access | Key errors |
|---|---|---|---|---|---|
| `/admin/catalog` | Page | Scenario query value | Hub cards, links, attention list, activity | Any allowed platform persona | No access state for support and finance |
| `/admin/catalog/categories` | Page | Scenario, page, sort, filter | Category tree and attributes | Catalog and pricing, super admin | No access, empty, error |
| `/admin/catalog/products` and `/admin/catalog/products/[id]` | Page | Variant id, scenario | Product list, variant detail, price editor, price history | Catalog and pricing, super admin | Not found, no access, stale notice |
| `/admin/catalog/procurement` | Page | Scenario, page | Receipt list, new receipt form | Inventory and procurement, super admin | No access, duplicate reference, validation |
| `/admin/catalog/inventory` | Page | Scenario, page, sort | Stock ledger, alerts, adjustment form | Inventory and procurement, super admin | No access, negative stock, validation |
| `createCategory` | Store action | Localized name, slug, parent id, attributes, reason | New category, activity event | Catalog and pricing, super admin | Duplicate slug, missing required attribute |
| `setPrice` | Store action | Variant id, amount string in BDT, reason | New active price, superseded old price, activity event | Catalog and pricing, super admin | Non integer amount, missing reason, stale notice |
| `recordReceipt` | Store action | Supplier, reference, date, lines, reason | Receipt, stock movements, activity event | Inventory and procurement, super admin | Duplicate reference, invalid line, missing reason |
| `adjustStock` | Store action | Variant id, signed quantity, reason | Movement, new balance, activity event | Inventory and procurement, super admin | Negative resulting stock, missing reason |
| `resolveAlert` | Store action | Alert id, reason | Resolved alert, activity event | Inventory and procurement, super admin | Alert not open, missing reason |

URL query values carry scenario, page, sort, and filter state. This follows the existing moderation queue pattern and keeps direct links reproducible.

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Open hub | Summary counts and attention items | Derived from catalog fixtures plus current store state |
| Create category | Localized name and attribute labels | Form input validated by zod, stored with the localized text helper |
| Create category | Reason and actor | Reason from form input, actor from the prototype persona in the session provider |
| Set price | Price shown and saved | Variant price in poisha from fixture or the form amount converted with the integer BDT helper |
| Set price | Commission note | Fixture note marked illustrative, never computed from a rate |
| Set price | Tax display | Decided in the project rules and spec 0010, no tax charge at launch |
| Set price | Stale notice | Scenario query value, never a live polling result |
| Record receipt | Supplier, reference, date, lines, unit cost | Form input validated by zod |
| Record receipt | New stock balance | Fixture stock plus signed movement quantities from the receipt lines |
| Adjust stock | Resulting balance | Fixture or store stock plus the signed adjustment, checked against zero |
| View inventory | Threshold and alert status | Per variant fixture threshold and store alert state |
| Any action | Timestamp on a new event | Browser clock at action time, formatted with Intl in the active locale |
| Any read | Locale | The active locale from next-intl routing |
| Any read | Visible labels and errors | English and Bangla namespaces under `lib/i18n/messages` |
| Any read | Access decision | Persona scope map in spec 0014 plus the new catalog scope map |
| Any list | Page, sort, and filter | URL query values parsed by the catalog getters |
| Any page | Not indexed directive | Existing admin layout metadata and per route metadata |

**Key invariants**:

- All money is integer BDT poisha. No float, no decimal input accepted, and no recomputation of a historical price.
- Stock never goes below zero. Every movement has a reason and an actor from the prototype session.
- Category slug, variant SKU, and receipt reference are unique in the mock state.
- One active price exists per variant. Setting a new price marks the old one superseded.
- CareU first party data is the only scope. No third party seller listing or shop data is edited.
- CareU first party commission is shown as not applicable. Pending rates and return rules are shown only as illustrative notes.
- No HTTP call, Prisma query, real auth decision, or real audit write occurs in this journey.

**Security model**:

This is a UI prototype, so there is no real access boundary here. The prototype gate and persona scope map decide which screens and actions a reviewer can see. The scope map follows spec 0014 and keeps catalog and pricing separate from inventory and procurement. Support and finance personas get a no access state. Real server side authorization remains deferred to the backend wiring phase and is required before any of these actions can write real data. The screens contain no personal data, payment data, or private documents, and all admin routes carry noindex metadata.

**Configuration required**: None. No new environment variable or credential is needed.

**Critical test scenarios**:

- Happy path: create a category, set a CareU price, record a receipt, adjust stock, then resolve a low stock alert and see all five activity events, verifies **AC-1**, **AC-2**, **AC-3**, **AC-5**, **AC-7**, **AC-8**, **AC-10**.
- Failure case: submit a duplicate slug, a non integer price, a duplicate receipt reference, and a stock adjustment below zero, then confirm no store state changes and inline errors remain, verifies **AC-2**, **AC-5**, **AC-7**, **AC-12**.
- Stale and recovery case: open the price editor with the stale scenario, then retry and cancel a failed simulated action, verifies **AC-11**, **AC-12**.
- Auth and permission: enter as catalog staff and confirm stock actions are blocked, then enter as inventory staff and confirm price actions are blocked, then enter as support and see the no access state, verifies **AC-9**.
- Policy boundary: confirm no approved rate, no tax charge, and no seller data appears on any screen, verifies **AC-4**, **AC-14**.

## Build plan

- [x] 1. Add the catalog operations mock contracts, seeded fixtures, localized text, getters, catalog scope map, scenario helpers, zod schemas, and the new versioned Zustand store with persona reset. Do not add a Prisma migration, satisfies **AC-2**, **AC-3**, **AC-5**, **AC-6**, **AC-11**, **AC-13**.
- [x] 2. Build the operations hub, category tree and attributes screen, and product and pricing screens with the create category and set price actions, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**.
- [x] 3. Build the procurement and inventory screens with receipts, stock ledger, adjustments, and low stock alerts, satisfies **AC-5**, **AC-6**, **AC-7**, **AC-8**.
- [x] 4. Wire role aware gates, activity history, inline validation, retry and cancel, and the stale notice, satisfies **AC-9**, **AC-10**, **AC-11**, **AC-12**.
- [x] 5. Register switcher shortcuts and scenarios, add English and Bangla messages, apply noindex metadata, and run the responsive, money, fixture, and prototype boundary pass, satisfies **AC-11**, **AC-13**, **AC-14**.

## Consequences

**Positive**:

- The four CareU operations can be reviewed as one believable flow before any backend work.
- Pending commission and tax policies stay visible without becoming invented rules.
- Role separation is rehearsed early, so backend wiring has a clear behavior to reproduce.
- The store, schemas, scope map, and scenarios follow patterns already accepted in specs 0004, 0005, 0014, and 0015.

**Negative / tradeoffs**:

- No value is persisted beyond the browser, and a persona switch resets the mock state.
- Stock and price correctness is simulated, so concurrency and idempotency remain untested here.
- Strict role separation adds no access states and extra wiring in the prototype.
- The journey needs a later backend wiring spec before any of these screens can affect real inventory or money.

**Neutral**:

- The existing generic `/admin/catalog` landing is replaced by a dedicated hub and four work areas.
- New mock files sit beside the existing platform admin mocks and store files.

## Follow-up

- [ ] Design the real CareU catalog, pricing, procurement, and inventory backend wiring after the UI approval checkpoint. Commission rates per category and return rules are still pending and must be confirmed before any real rate is applied.
- [ ] Confirm that the future multi branch work should add stock location fields to these mock contracts when that decision is made.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
