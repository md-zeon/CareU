# 0017. Platform orders, payments, COD, and delivery operations journey

**Date**: 2026-11-28
**Status**: In Progress
**Code**: `lib/mock/platform-admin/operations/`, `lib/store/admin/operations-*.ts`, `components/admin/operations/`, `app/[locale]/(admin)/admin/orders/`, `lib/prototype/config.ts`, `tests/operations-prototype.test.ts`

## Summary

This spec defines the platform operations prototype for orders, payments, cash on delivery, and delivery oversight. A mock operations reviewer can enter from the admin shell, follow one order from its saved snapshots through payment and cash on delivery status to delivery assignment and proof views, and see a local activity trail for each simulated action. Everything runs on stable mock fixtures in a versioned browser store, so the screens can be approved before any database writes, real authorization, payment handling, or courier call is added. CareU owns the full cash on delivery workflow in both labels and available actions, and every business value still pending approval stays visibly unconfirmed.

## Requirements

**User stories**:

- As a product reviewer, I want to reach operations work from the admin shell so that I can approve the order to delivery experience before backend wiring.
- As a reviewer checking policy, I want payment, fulfilment, and cash on delivery shown as separate concerns so that no browser redirect looks like proof of payment and no seller appears to collect cash.
- As a reviewer checking role boundaries, I want delivery operations and finance personas to see different work so that the prototype rehearses the recorded separation of duties.
- As a developer, I want one mock contract, one scenario map, and one operations store so that the work areas stay consistent without real backend behavior.

**Acceptance criteria** (the contract, each criterion is independently checkable):

- **AC-1**: A mock platform user can enter from the admin shell and see an operations hub at `/admin/orders` with summary cards, quick links to the four work areas, an attention list, recent activity, and a visible prototype only label.
- **AC-2**: The orders queue shows status tabs with counts, filters, and URL bound pagination, and an invalid page value falls back to page 1. Its detail view shows immutable money and item snapshots, one shipment per shop in a multi seller order, status history, and payment and cash on delivery summaries kept separate from fulfilment.
- **AC-3**: Shipment steps simulate pending, packed, shipped, out for delivery, and delivered, plus cancelled and returned capability views. Partial fulfilment, partial cancellation, partial return, and partial refund remain read only where policy is pending, and each simulated step appends one activity event.
- **AC-4**: The payments queue shows pending, settled, failed, delayed, and uncertain states with amount, method, and reference. Payment detail shows event history and keeps payment status visually separate from shipment status.
- **AC-5**: A simulated reconciliation moves a verified pending payment to settled, keeps failed as failed, and moves delayed or uncertain to reconciled only with a verification reference and a reason. A browser redirect never counts as proof, and a repeat action on a terminal record is rejected with no duplicate event.
- **AC-6**: The cash on delivery board shows collection, courier held, remittance, and open discrepancy items under CareU ownership with amount, actor, reference, evidence label, and history. Seller screens in this journey never offer collection, remittance, or reconciliation actions.
- **AC-7**: A cash shortage or discrepancy stays an open review item until a reasoned and evidenced adjustment resolves it. It is never auto classified as seller debt or a confirmed CareU expense, and the resolution appends one activity event.
- **AC-8**: The delivery board distinguishes seller managed and CareU managed shipments, supports manual assignment and reassignment to a staff or courier label, shows tracking fields and assignment history, and makes no courier API call.
- **AC-9**: Proof of delivery views show confirmation, recipient name, optional photo or signature placeholders, timestamp, and staff or courier identity. No upload, real file URL, or signed link appears.
- **AC-10**: Platform admin sees all flows and actions. Delivery operations sees orders, shipments, and delivery. Finance sees payments and cash on delivery. Customer support gets read only order views. Other platform personas get a no access state, and guests or non platform personas see the existing sign in required prototype gate.
- **AC-11**: A sensitive simulated action, including payment reconciliation, cash on delivery adjustment, cash remittance, and delivery reassignment, requires a reason and appends one activity event with actor persona, subject, reason, and time label. A repeated action on a terminal record is refused without a duplicate event, and no real audit row is written.
- **AC-12**: Simulated changes persist in a versioned Zustand store with zod schemas, typed results, manual rehydration, persona reset, and corrupted state fallback. No action calls an HTTP endpoint, queries Prisma, starts a server action, or creates a real payment, cash, stock, or delivery effect.
- **AC-13**: Delivery fee bearer, free delivery threshold, return and refund windows, payout cadence, and any rate or threshold that is still pending stay labeled as unconfirmed. Tax is not applied at launch, and no first party sale is shown as carrying a third party seller commission or payout liability.
- **AC-14**: Every work area can show default, empty, loading, error, success, no access, validation, and stale notice states through the shared scenario query value. Unknown scenario values fall back to default, unknown identifiers show a not found view, and invalid input blocks the simulated write with inline errors and keeps the form open for retry or cancel.
- **AC-15**: Every visible string is available in English and Bangla through next-intl, all money is integer BDT poisha, admin routes carry noindex metadata and stay out of the sitemap, and no real payment or personal data is placed in browser storage.
- **AC-16**: A reviewer can complete the main flow from the admin shell, open the hub, open an order, inspect its snapshots and payment, view cash on delivery status, assign delivery, view proof, and return to the hub with the activity list updated. Every key screen has a prototype switcher shortcut.

## Decision

**Chosen option**: Option 1, a full mock facade under `/admin/orders` with one hub, four work areas, typed fixtures, and a separate versioned operations store.

This keeps the journey inside the accepted prototype boundary while giving reviewers one believable path through orders, payments, cash on delivery, and delivery. Real payment callbacks, stock changes, authorization, and audit records stay outside this build.

**Implementation skills**: `zustand-persist-state` (project skill, `.agents/skills/zustand-persist-state/`) for versioned stores and rehydration guards · `nextjs-zustand` (project skill, `.agents/skills/nextjs-zustand/`) for App Router store boundaries and selectors · `zod` (project skill, `.agents/skills/zod/`) for shared action input schemas

## Feature design

**Data model sketch**:

The target is typed UI mock data. There is no Prisma model, no migration, and no persistence beyond the browser store.

| Entity | Key fields | Primary key | Relationships and constraints |
|---|---|---|---|
| `MockAdminOrderView` | order number, placed time label, customer label, payment method, integer BDT money snapshots, overall status | `id`, a stable order id | 1 to many `MockAdminShipmentView`, 1 to 1 `MockAdminPaymentView`, 0 to many cash on delivery records through shipments |
| `MockAdminShipmentView` | `orderId`, `shopId`, fulfilment status, status history, tracking code, delivery fee snapshot, immutable item snapshots | `id` | Many to 1 order, 1 to many item snapshots, 0 to 1 delivery assignment, 0 to many cash on delivery records |
| `MockAdminOrderItemSnapshot` | `shipmentId`, title, variant label, quantity, unit price snapshot, line total snapshot | `id` | Many to 1 shipment. Snapshots are never recomputed in the prototype |
| `MockAdminPaymentView` | `orderId`, method, payment status, reference, amount snapshot, event history | `id` | 1 to 1 order. Status is separate from shipment status |
| `MockAdminCodCollection` | `shipmentId`, collected amount, holder label, collection time label, evidence label | `id` | Many to 1 shipment. CareU collection only |
| `MockAdminCodRemittance` | `shipmentId`, amount, method, destination reference, status, actor, time label | `id` | Many to 1 shipment, optional link to one collection |
| `MockAdminCodDiscrepancy` | `shipmentId`, amount, status, reason label, evidence label, actor, resolution note | `id` | Many to 1 shipment. Stays open until a reasoned adjustment resolves it |
| `MockAdminDeliveryAssignment` | `shipmentId`, method, assignee label, assignee kind, scheduled time, updated time, status, assignment history | `id` | 1 to 1 shipment. Seller managed shipments have no CareU assignment |
| `MockOpsActivityEvent` | subject kind and id, action, actor persona, reason, time label | `id` | 0 to 1 link to any subject above. Append only in the store |
| `OpsPersonaScope` | role key, visible work area ids, allowed actions | `roleKey` | Extends the persona map from spec 0014 |

Prefixed and stable ids are used for fixtures and scenario links. Queue counts, status tabs, and page totals are derived at read time. Pending policy values live as explicit unconfirmed fixture labels, never as approved numbers.

**State transitions** (prototype display states only):

| Subject | Transition | Trigger | Result |
|---|---|---|---|
| Shipment | pending to packed to shipped to out for delivery to delivered | Operations user advances a simulated step | Store status changes and one history event is appended |
| Shipment | cancelled or returned | Scenario selected | Capability view with read only partial action guidance |
| Payment | pending to settled | Verified reconciliation with reference and reason | Payment status changes, browser redirect alone never triggers it |
| Payment | delayed or uncertain to reconciled | Reasoned reconciliation with reference | Reconciled status and one activity event |
| Payment | failed | Scenario selected | Failed terminal view with no settlement |
| Cash on delivery | collected to courier held to remitted | CareU collection and remittance actions recorded | Lifecycle advances with amount, actor, and reference |
| Cash discrepancy | open to resolved | Reasoned and evidenced adjustment | Discrepancy resolved, no automatic seller debt or expense classification |
| Delivery | unassigned to assigned to proof recorded | Manual assign or reassignment, then proof view | Assignment history and proof placeholder recorded locally |
| Every sensitive record | active to terminal | Final action recorded | Repeat action refused with a notice and no duplicate event |

**API surface**:

No HTTP endpoint or server action is added. The route pages use typed getters, and the browser store exposes typed actions.

| Surface | Kind | Key inputs | Key outputs | Prototype access | Key errors or states |
|---|---|---|---|---|---|
| `/admin/orders` | Page | scenario query value | Hub cards, quick links, attention list, activity | Allowed platform personas | Gate, no access, empty, loading, error |
| `/admin/orders/orders` and `/admin/orders/orders/[id]` | Page | scenario, status, filter, page, id | Orders queue and shipment detail | Admin, delivery operations, finance, support read only | Not found, invalid page, unknown scenario, stale notice |
| `/admin/orders/payments` and `/admin/orders/payments/[id]` | Page | scenario, status, page, id | Payments queue, payment detail, reconcile form | Admin, finance | Not found, terminal conflict, validation |
| `/admin/orders/cod` and `/admin/orders/cod/[id]` | Page | scenario, status, page, id | Cash on delivery lifecycle board and detail | Admin, finance | Not found, invalid reason, terminal conflict |
| `/admin/orders/delivery` and `/admin/orders/delivery/[id]` | Page | scenario, status, page, id | Assignment board, shipment detail, proof view | Admin, delivery operations | Not found, reassignment conflict, validation |
| Operations getters | Sync functions in `lib/mock/platform-admin/operations/` | scenario, status, filter, page, id | Typed queues, details, tabs, counts, scope map | Prototype UI only | Unknown id returns not found, unknown scenario falls back to default |
| `advanceShipment` | Store action | shipment id, next step, reason, active persona | Updated shipment, history event, activity event | Admin, delivery operations | Invalid transition, missing reason, terminal conflict |
| `reconcilePayment` | Store action | payment id, verification reference, status, reason, active persona | Updated payment, activity event | Admin, finance | Missing reference, missing reason, terminal conflict |
| `recordCodCollection` and `recordCodRemittance` | Store actions | shipment id, amount, method, destination reference, reason, active persona | Cash on delivery record, activity event | Admin, finance | Invalid amount, missing reason, duplicate reference |
| `resolveCodDiscrepancy` | Store action | discrepancy id, evidence label, adjustment amount, reason, active persona | Resolved discrepancy, activity event | Admin, finance | Missing evidence, missing reason, terminal conflict |
| `assignDelivery` and `reassignDelivery` | Store actions | shipment id, assignee label, kind, reason, active persona | Assignment record, history event, activity event | Admin, delivery operations | Seller managed shipment, missing reason, stale notice |
| `recordProof` | Store action | shipment id, recipient label, confirmation, proof placeholder label, active persona | Proof placeholder record, activity event | Admin, delivery operations | Missing confirmation, missing recipient, terminal conflict |
| Prototype shortcut config | Typed config in `lib/prototype/config.ts` | none | Operations shortcuts and scenarios | Prototype only | Planned routes resolve to a clear not built view |

**Value sourcing** (every value an acceptance criterion needs names its source):

| Action | Value produced or displayed | Source |
|---|---|---|
| Open hub | Summary counts, attention items, recent activity | Derived from operations fixtures and current store events |
| Render orders queue | Order number, status, placed time, amount, tabs, counts | `MockAdminOrderView` fixtures, derived at read time |
| Render shipment detail | Item title, variant, quantity, unit price, line total, delivery fee | `MockAdminOrderItemSnapshot` and `MockAdminShipmentView` fixtures, never recomputed from live catalogue |
| Show payment and fulfilment | Payment status and shipment status | `MockAdminPaymentView.status` and `MockAdminShipmentView.status`, shown separately |
| Reconcile payment | Verification reference, reason, resulting status | Validated form input, zod schema, and the confirmed transition table above |
| Show cash on delivery | Collection, holder, remittance, discrepancy, evidence label | `MockAdminCodCollection`, `MockAdminCodRemittance`, and `MockAdminCodDiscrepancy` fixtures plus store records |
| Resolve discrepancy | Adjustment amount, evidence label, reason | Validated form input, never an automatic seller debt calculation |
| Show delivery assignment | Method, assignee label and kind, schedule, tracking, history | `MockAdminDeliveryAssignment` fixtures, validated assignment form, and store events |
| Show proof of delivery | Confirmation, recipient, placeholder label, timestamp, identity | Proof fixture labels and validated form input, no real file reference |
| Record any action | Actor persona, time label, reason, subject | Active persona from `usePrototypeSession()`, browser clock formatted with Intl in the active locale, validated form input |
| Show role view | Visible areas, allowed actions, no access view | `OpsPersonaScope` extending the spec 0014 persona map and the existing prototype gate |
| Show pending policy values | Unconfirmed labels for fee bearer, threshold, windows, cadence | Explicit unconfirmed fixture labels and next-intl messages, never a computed approved value |
| Format money | Integer BDT poisha display | Fixture and form values converted with the existing integer BDT helper from `lib/money/` |
| Build queue links | Scenario, status, filter, page, and sort | URL query values parsed by the operations getters, invalid values fall back to defaults |
| Show metadata | Locale aware title, description, noindex robots | Existing admin metadata conventions from spec 0012 and spec 0014 |
| Reset scenario state | Active persona and stored records | Prototype session provider and versioned store reset on persona change |

**Key invariants**:

- No Prisma query, HTTP call, server action, real auth decision, real audit row, or backend write is introduced by this journey.
- Payment status, fulfilment status, and cash on delivery status remain separate on every surface.
- A browser redirect never proves payment. Verification reference and reason are required before a simulated settlement or reconciliation.
- CareU owns the full cash on delivery workflow. No seller collection, remittance, reconciliation, or cash disbursement action appears.
- A cash shortage stays an open review item until a reasoned and evidenced adjustment resolves it.
- Order lines and money values are historical snapshots from fixtures and are never recomputed.
- All money is integer BDT poisha. No tax charge is applied, and no first party sale carries seller commission or payout liability.
- Every sensitive action needs a reason and appends one local activity event. Terminal records refuse repeat actions.
- Store records are scoped to the active persona and reset on persona change. No auth token, payment secret, account detail, or personal data is stored.
- Admin routes are private prototype surfaces with noindex metadata and no sitemap entry.

**Security model**:

This feature adds no protected backend operation. The prototype gate and persona scope map rehearse policy and are never a server access boundary. Customer and seller order data here is mock only. No real payment credential, verification document, bank detail, wallet detail, or delivery file is shown or stored. Proof of delivery and cash evidence are labels without file URLs. In the real system these records are financial and personal data, so backend wiring features 25 through 28 must resolve the server session, check ownership or permission on every read and write, enforce separation of finance and delivery duties, and append durable audit records. That work is outside this prototype.

**Configuration required**:

None. No new environment variable, credential, or third party account is needed.

**Critical test scenarios** (each maps to an acceptance criterion in `## Requirements`):

- Happy path: open the hub, advance a shipment step, reconcile a pending payment with a reference, record a CareU cash collection, assign delivery, view proof, and confirm the activity list, verifies **AC-1**, **AC-3**, **AC-5**, **AC-6**, **AC-8**, **AC-16**.
- Failure case: submit a reconciliation without a reference, a cash adjustment without evidence, a reassignment on a seller managed shipment, and a duplicate terminal action, then confirm inline errors and no store change, verifies **AC-5**, **AC-7**, **AC-8**, **AC-11**, **AC-14**.
- State case: open unknown id, invalid page, unknown scenario, empty queue, stale notice with retry, and corrupted stored state, verifies **AC-2**, **AC-14**.
- Auth and permission: platform admin sees all flows, delivery operations cannot reconcile payments, finance cannot assign delivery, support gets read only order views, other personas get no access, and a guest gets the gate, verifies **AC-10**.
- Policy boundary: confirm every pending value is unconfirmed, no tax charge appears, no seller cash action appears, a shortage is only an open item, and a browser redirect never settles a payment, verifies **AC-5**, **AC-7**, **AC-13**.
- Prototype boundary: no network call, no Prisma call, bilingual strings, integer BDT, noindex routes, and persona reset, verifies **AC-12**, **AC-15**.

## Build plan

Build approach: **Facade**. Stand up the hub and one thin order to delivery thread first, then thicken each work area on the same contract, then finish states and boundaries. No migration is part of this build.

- [x] 1. Add operations mock contracts, seeded fixtures, localized text, getters, scenario helpers, `OpsPersonaScope`, zod action schemas, and a separate versioned Zustand store with persona reset and corrupted state fallback. Do not add a Prisma migration, satisfies **AC-12**, **AC-13**, **AC-14**, **AC-15**.
- [x] 2. Build the operations hub and the orders queue and detail thread with status tabs, URL bound pagination, immutable snapshots, per shop shipments, status history, and simulated shipment steps, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-16**.
- [x] 3. Build the payments queue and detail with the full status set, event history, and reasoned reconciliation with a verification reference, satisfies **AC-4**, **AC-5**, **AC-11**.
- [x] 4. Build the cash on delivery board and detail with collection, courier held, remittance, open discrepancy, evidenced resolution, and CareU ownership wording, satisfies **AC-6**, **AC-7**, **AC-11**, **AC-13**.
- [x] 5. Build the delivery board, manual assignment and reassignment, tracking fields, proof placeholders, and assignment history with no courier call, satisfies **AC-8**, **AC-9**, **AC-11**.
- [x] 6. Apply the persona scope map, activity history, validation and recovery, all scenario states, English and Bangla messages, noindex metadata, switcher shortcuts, and a no backend boundary pass, satisfies **AC-10**, **AC-11**, **AC-12**, **AC-14**, **AC-15**, **AC-16**.

## Consequences

**Positive**:

- Reviewers get one believable path from order to delivery before backend wiring begins.
- Payment, fulfilment, and cash on delivery stay separate in both data and screen language.
- CareU ownership of cash on delivery is rehearsed early, so seller cash handling cannot creep into the prototype.
- Pending business rules stay labeled, so approval does not accidentally turn a placeholder into policy.
- One store and one scope map make the four work areas consistent and easy to reset.

**Negative / tradeoffs**:

- State lives only in the browser and resets when the persona changes.
- Simulated actions do not prove concurrency, idempotency under real retries, or callback verification.
- Four work areas with queue and detail surfaces add more routes and state coverage than a single workbench.
- Strict persona separation adds no access states and extra scope wiring.
- The prototype can drift from real rules if backend wiring does not reproduce this contract deliberately.

**Neutral**:

- No schema change, migration, environment variable, credential, or new dependency is introduced.
- The generic `/admin/orders` landing is replaced by a dedicated hub and four work areas.
- New mock files sit beside the existing platform admin mocks and store files.

## Follow-up

- Design the real order, payment, cash on delivery, and delivery backend wiring after the UI approval checkpoint. Callback verification, reconciliation, and server side authorization belong there.
- Confirm the pending policies before backend wiring: delivery fee bearer and free delivery threshold, return and refund windows, payout cadence, and any rate or threshold shown as unconfirmed here.
- Keep the `/admin/orders` hub, route metadata, prototype shortcut config, and persona scope map current as the remaining Phase 3 admin journeys land.
- Add the client store and validation conventions to `lib/store/AGENTS.md` with a one line pointer in root `AGENTS.md`, instead of repeating area specific rules in the root file.
- Read the relevant Next 16 guide under `node_modules/next/dist/docs/` before implementing the new routes, as required by root `AGENTS.md`.
- Replace prototype gates, browser state, and local activity events with server enforced access, durable records, and append only audit trails in backend wiring features 25 through 28.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
