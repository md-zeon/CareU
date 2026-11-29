# 0017. Platform orders, payments, COD, and delivery operations journey

**Date**: 2026-11-29
**Status**: Accepted
**Code**: `lib/mock/platform-admin/operations/`, `lib/store/admin/operations-*.ts`, `components/admin/operations/`, `app/[locale]/(admin)/admin/orders/`, `lib/prototype/config.ts`, `tests/operations-prototype.test.ts`

## Summary

This spec defines the platform operations prototype for orders, payments, cash on delivery, and delivery oversight. A mock operations reviewer can enter from the admin shell, follow one order from its saved snapshots through payment and cash on delivery status to delivery assignment and proof views, and see a local activity trail for each simulated action. Everything runs on stable mock fixtures in a versioned browser store, so the screens can be approved before any database writes, real authorization, payment handling, or courier call is added. The build is in the repo and the reviewer checklist in `verify.md` was executed with every step passing. CareU owns the full cash on delivery workflow in both labels and available actions, and every business value still pending approval stays unconfirmed in the code contract and the message catalogs.

## Requirements

**User stories**:

- As a product reviewer, I want to reach operations work from the admin shell so that I can approve the order to delivery experience before backend wiring.
- As a reviewer checking policy, I want payment, fulfilment, and cash on delivery shown as separate concerns so that no browser redirect looks like proof of payment and no seller appears to collect cash.
- As a reviewer checking role boundaries, I want delivery operations and finance personas to see different work so that the prototype rehearses the recorded separation of duties.
- As a developer, I want one mock contract, one scenario map, and one operations store so that the work areas stay consistent without real backend behavior.

**Acceptance criteria** (the contract, each criterion is independently checkable):

- **AC-1**: A mock platform user can enter from the admin shell and see an operations hub at `/admin/orders` with summary cards, quick links to the four work areas, an attention list, recent activity, and a visible prototype only label.
- **AC-2**: The orders queue shows status tabs built by `buildStatusTabs`, filters, and URL bound pagination. An invalid page value falls back to page 1. Its detail view shows immutable money and item snapshots, one shipment per shop in a multi seller order, status history, and payment and cash on delivery summaries kept separate from fulfilment.
- **AC-3**: Shipment steps simulate pending, packed, shipped, out for delivery, and delivered. Cancelled, returned, and partial action capability views stay in the seller shipment journey while policy is pending, so this admin journey offers no cancellation or return action. Each simulated step appends one activity event.
- **AC-4**: The payments queue shows pending, settled, failed, delayed, uncertain, and reconciled states with amount, method, and reference. Payment detail shows event history and keeps payment status visually separate from shipment status.
- **AC-5**: A simulated reconciliation moves a verified pending online payment to settled, and a verified delayed or uncertain record to reconciled. Failed, settled, and reconciled are terminal. The action requires a verification reference, an allowed reason code, and a written reason. A browser redirect never counts as proof, and a repeat action on a terminal record is rejected with no duplicate event. The uncertain cash on delivery fixture starts as an open review item. Any local reconciliation of it still needs a verified reference and reason and is not an approved backend rule.
- **AC-6**: The cash on delivery board shows collection, courier held, remittance, and open discrepancy items under CareU ownership with amount, actor, reference, status, and history. A collection carries an evidence label, a remittance carries a matching amount and unique destination reference, and a discrepancy carries evidence. Seller screens in this journey never offer collection, remittance, or reconciliation actions.
- **AC-7**: A cash shortage or discrepancy stays an open review item until a reasoned and evidenced adjustment resolves it. It is never auto classified as seller debt or a confirmed CareU expense, and the resolution appends one activity event.
- **AC-8**: The delivery board distinguishes seller managed and CareU managed shipments, supports manual assignment and reassignment to a `careu_staff` or `courier` label, shows tracking fields and assignment history, and makes no courier API call. The `seller_staff` enum value can appear in persisted history but is not accepted by either protected action.
- **AC-9**: Proof of delivery views require a true confirmation and an assigned CareU managed shipment. They show recipient name, optional photo or signature placeholders with literal key fallbacks, timestamp, and staff or courier identity. No upload, real file URL, or signed link appears.
- **AC-10**: Platform admin sees all flows and actions. Delivery operations sees the hub, orders, and delivery. Finance sees the hub, orders, payments, and cash on delivery. Customer support gets read only hub and order views. Catalogue and inventory personas get a no access state, and guests or non platform personas see the existing sign in required prototype gate.
- **AC-11**: A sensitive simulated action, including payment reconciliation, cash on delivery adjustment, cash remittance, and delivery reassignment, requires a reason and appends one activity event with actor persona, subject, reason code, reason, and time label. A repeated action on a terminal record is refused without a duplicate event, and no real audit row is written.
- **AC-12**: Simulated changes persist in `careu.prototype.admin-operations-v1` version 1 with manual rehydration, persona reset, zod validation, typed result envelopes, and corrupted state fallback. No action calls an HTTP endpoint, queries Prisma, starts a server action, or creates a real payment, cash, stock, or delivery effect.
- **AC-13**: Rendered pending policy badges cover fee bearer, return and refund windows, payout cadence, and the confirmed boundary labels. The `freeDeliveryThreshold` and `pendingTitle` keys exist in both catalogs but are not rendered by current call sites, so they stay unconfirmed but must not be described as visible. Tax is not applied at launch, and no first party sale is shown as carrying a third party seller commission or payout liability.
- **AC-14**: Every work area can show default, empty, loading, error, success, stale notice, and validation states through the shared scenario query value. Unknown scenario values fall back to default, unknown identifiers show a not found view, invalid input blocks the simulated write with inline errors, and no access comes from the persona scope map rather than a scenario value.
- **AC-15**: Every visible string is available in English and Bangla through next-intl, all money is integer BDT poisha, admin routes carry noindex metadata and stay out of the sitemap, and no real payment or personal data is placed in browser storage.
- **AC-16**: A reviewer can complete the main flow from the admin shell, open the hub, open an order, inspect its snapshots and payment, view cash on delivery status, assign delivery, view proof, and return to the hub with the activity list updated. The prototype switcher exposes the exact shortcut set named in the canonical contract below.

## Decision

**Chosen option**: Option 1, a full mock facade under `/admin/orders` with one hub, four work areas, typed fixtures, and a separate versioned operations store.

This keeps the journey inside the accepted prototype boundary while giving reviewers one believable path through orders, payments, cash on delivery, and delivery. Real payment callbacks, stock changes, authorization, and audit records stay outside this build.

**Implementation skills**: `zustand-persist-state` (project skill, `.agents/skills/zustand-persist-state/`) for versioned stores and rehydration guards · `nextjs-zustand` (project skill, `.agents/skills/nextjs-zustand/`) for App Router store boundaries and selectors. Shared action input schemas use the installed `zod` library, not a separate skill.

## Feature design

**Data model sketch**:

The target is typed UI mock data. There is no Prisma model, no migration, and no persistence beyond the browser store.

| Entity | Key fields | Primary key | Relationships and constraints |
|---|---|---|---|
| `MockAdminOrderView` | order number, placed time label, customer label, payment method, integer BDT money snapshots, overall status | `id`, a stable order id | 1 to many `MockAdminShipmentView`, 1 to 1 `MockAdminPaymentView`, 0 to many cash on delivery records through shipments |
| `MockAdminShipmentView` | `orderId`, `shopId`, fulfilment status, status history, tracking code, delivery fee snapshot, immutable item snapshots | `id` | Many to 1 order, 1 to many item snapshots, 0 to 1 delivery assignment, 0 to many cash on delivery records |
| `MockAdminOrderItemSnapshot` | `shipmentId`, title, variant label, quantity, unit price snapshot, line total snapshot | `id` | Many to 1 shipment. Snapshots are never recomputed in the prototype |
| `MockAdminPaymentView` | `orderId`, method, payment status, reference, amount snapshot, event history | `id` | 1 to 1 order. Status is separate from shipment status |
| `MockAdminCodCollection` | `shipmentId`, collected amount, holder kind and label, status, evidence label, actor, time label | `id` | Many to 1 shipment. CareU collection only |
| `MockAdminCodRemittance` | `shipmentId`, `collectionId`, amount, method, destination reference, status, actor, time label | `id` | Many to 1 shipment and optional link to one collection |
| `MockAdminCodDiscrepancy` | `shipmentId`, amount, status, reason label, evidence label, actor, resolution note, adjustment amount, resolver and time | `id` | Many to 1 shipment. Stays open until a reasoned adjustment resolves it |
| `MockAdminDeliveryAssignment` | `shipmentId`, method, assignee kind and label, schedule, status, updated time, assignment history | `id` | 1 to 1 shipment. Seller managed shipments have no CareU assignment |
| `MockShipmentStatusEvent` | `shipmentId`, status, time label, actor persona, optional note | `id` | Many to 1 shipment. Append only in the store |
| `MockPaymentEvent` | `paymentId`, status, time label, source label, optional reference and note | `id` | Many to 1 payment. Append only in the store |
| `MockDeliveryAssignmentEvent` | `shipmentId`, action, assignee kind and label, time label, actor persona, optional reason | `id` | Many to 1 assignment. Append only in the store |
| `MockAdminProofRecord` | `shipmentId`, `assignmentId`, true confirmation, recipient label, photo label, signature label, identity label, recorded time, actor | `id` | Many to 1 shipment. No file URL or signed link |
| `MockOpsActivityEvent` | subject kind and id, action, actor persona, reason code, reason, time label | `id` | 0 to 1 link to any subject above. Append only in the store |
| `OpsPersonaScope` | `roleKey`, `visibleAreaIds`, `allowedActions`, `readOnly` | `roleKey` | Extends the platform persona map from spec 0014. An empty `allowedActions` list means no simulated writes, and `opsActionAllowed` also checks area access |

Derived view contracts sit beside these records. `OpsListPage<T>` carries `rows`, `page`, `pageSize`, `totalPages`, `totalRows`, `sort`, `status`, and `filter`; it has no `tabs` field. Status tabs come from `buildStatusTabs` as `{ status, count }[]`, beginning with `all`. `OpsHubSummary`, `OpsCodRow`, `OpsDeliveryRow`, and `OpsAttentionItem` shape the hub and board views. Order statuses include `processing` in addition to the order states named above.

Prefixes and stable ids are used for fixtures and scenario links. Queue counts, status tabs, and page totals are derived at read time with `OPS_PAGE_SIZE = 6`. Pending policy values come from `Admin.operations.policy.*` messages in both catalogs. The exact canonical contract follows so a builder does not invent a smaller map.

**Canonical prototype contract**:

| Contract | Source of truth |
|---|---|
| Entities, enums, derived view types | `lib/mock/platform-admin/operations/types.ts` |
| Stable fixtures and review anchors | `lib/mock/platform-admin/operations/fixtures.ts` |
| Scenario parsing, list pages, status tabs, hub derivations | `lib/mock/platform-admin/operations/getters.ts` |
| Persona scope, area and action rules, reason code rules | `lib/mock/platform-admin/operations/scope.ts` |
| Action inputs, result envelopes, stored state shape | `lib/store/admin/operations-types.ts` |
| zod input schemas and persisted state schema | `lib/store/admin/operations-schemas.ts` |
| Store guards, transitions, event writes, persistence behavior | `lib/store/admin/operations-store.ts` |
| Error and validation message keys | `lib/store/admin/operations-message-keys.ts` |
| Prototype switcher shortcuts | `lib/prototype/config.ts`, lines 372 to 396 |
| ICU translation boundary and count labels | `components/admin/operations/ops-i18n.ts` |
| English and Bangla catalogs | `lib/i18n/messages/en.json`, `lib/i18n/messages/bn.json` |
| Regression coverage | `tests/operations-prototype.test.ts` |

Exact enums:

| Name | Values |
|---|---|
| Area ids | `hub`, `orders`, `payments`, `cod`, `delivery` |
| Actions | `advance_shipment`, `reconcile_payment`, `record_cod_collection`, `record_cod_remittance`, `resolve_cod_discrepancy`, `assign_delivery`, `reassign_delivery`, `record_proof` |
| Reason codes | `shipment_progress`, `payment_verification`, `cash_collection`, `cash_remittance`, `cash_adjustment`, `delivery_assignment`, `delivery_reassignment`, `proof_recorded`, `other` |
| Scenarios | `default`, `empty`, `loading`, `error`, `success`, `stale`, `validation` |
| Order statuses | `pending`, `processing`, `shipped`, `delivered`, `cancelled`, `returned` |
| Shipment statuses | `pending`, `packed`, `shipped`, `out_for_delivery`, `delivered`, `cancelled`, `returned` |
| Payment statuses | `pending`, `settled`, `failed`, `delayed`, `uncertain`, `reconciled` |
| Cash on delivery statuses | `none`, `collected`, `courier_held`, `remitted`, `discrepancy_open`, `resolved` |
| Delivery statuses | `unassigned`, `assigned`, `proof_recorded` |
| Payment methods | `online`, `cod` |
| Delivery methods | `careu_managed`, `seller_managed` |
| Assignee kinds | `careu_staff`, `courier`, `seller_staff` |
| Remittance methods | `bank_transfer`, `mobile_wallet` |
| Sorts | `newest`, `reference`, `status` |
| Filters | `all`, `careu_first_party`, `third_party`, `careu_managed`, `seller_managed`, `online`, `cod`, `courier_held`, `discrepancy_open` |

`OpsMoney` is a string holding integer poisha so persisted mock records survive JSON serialization. Assignment and reassignment forms accept only `careu_staff` and `courier`. The `seller_staff` value remains valid in the persisted assignment history shape, but no protected action accepts it.

Action envelope and validation:

- Every store action returns `OpsResult<T>` as `{ ok: true, data: T }` or `{ ok: false, error: { code, messageKey, fieldErrors? } }`.
- Error codes are `invalid`, `forbidden`, `not_found`, `conflict`, and `stale`. `fieldErrors` is keyed by form field name.
- Reference values use `/^[A-Z0-9][A-Z0-9-]{3,39}$/`. Whole BDT amounts use `/^[1-9]\d*$/` and pass through `bdtToPoisha(BigInt(value))`.
- Reason text is 3 to 280 characters. Evidence labels are 2 to 120 characters. Assignee label and schedule are 2 to 80 characters. Recipient is 2 to 80 characters. Photo and signature labels are optional and at most 120 characters.
- Reason codes are action specific, as listed below. Every action requires a reason code and a written reason.

| Group | Exact message keys |
|---|---|
| Result errors | `operations.errors.forbidden`, `operations.errors.invalid`, `operations.errors.invalidLocale`, `operations.errors.notFound`, `operations.errors.conflict`, `operations.errors.stale`, `operations.errors.duplicateReference`, `operations.errors.invalidTransition`, `operations.errors.terminal`, `operations.errors.sellerManaged`, `operations.errors.codRequired`, `operations.errors.amountMismatch` |
| Field validation | `operations.errors.reasonRequired`, `operations.errors.reasonTooLong`, `operations.errors.invalidReason`, `operations.errors.referenceRequired`, `operations.errors.invalidReference`, `operations.errors.evidenceRequired`, `operations.errors.invalidAmount`, `operations.errors.invalidTargetStatus`, `operations.errors.invalidAssignee`, `operations.errors.invalidAssigneeKind`, `operations.errors.invalidMethod`, `operations.errors.invalidSchedule`, `operations.errors.recipientRequired`, `operations.errors.invalidConfirmation`, `operations.errors.noteTooLong` |

Action outputs and terminal rules:

| Action | Success data | Resulting state | Terminal or guard rule |
|---|---|---|---|
| `advanceShipment` | `MockAdminShipmentView` | Only the next step in `pending` to `packed` to `shipped` to `out_for_delivery` to `delivered` | `delivered`, `cancelled`, and `returned` have no next step |
| `reconcilePayment` | `MockAdminPaymentView` | `pending` to `settled`, or `delayed` and `uncertain` to `reconciled` | `failed`, `settled`, and `reconciled` are terminal |
| `recordCodCollection` | `MockAdminCodCollection` | `courier` holder gives `courier_held`, staff holder gives `collected` | One collection per shipment and unique uppercase reference |
| `recordCodRemittance` | `MockAdminCodRemittance` | Collection becomes `remitted`, shipment becomes `remitted` when no discrepancy is open | Requires one collection, exact amount match, and unique uppercase destination reference. No separate evidence input |
| `resolveCodDiscrepancy` | `MockAdminCodDiscrepancy` | Discrepancy becomes `resolved`, shipment becomes `resolved` when no other discrepancy is open | Requires evidence label, adjustment amount, reason, and an open discrepancy |
| `assignDelivery` | `MockAdminDeliveryAssignment` | CareU managed shipment becomes `assigned` | Seller managed is forbidden. Existing assignment must be absent or `unassigned` |
| `reassignDelivery` | `MockAdminDeliveryAssignment` | Assignment keeps `assigned` and appends a `reassigned` event | Seller managed is forbidden. Existing assignment must be `assigned` |
| `recordProof` | `MockAdminProofRecord` | Assignment becomes `proof_recorded` | CareU managed, assigned shipment, true confirmation, and no existing proof |

Fixture anchors used by the reviewer checklist:

| Anchor | Starting state |
|---|---|
| `order-1001` | Online order with `shp-1001-a` for CareU and `shp-1001-b` for a third party seller |
| `pay-1001` | Settled online payment with a verified callback event |
| `pay-1004` | Pending online payment with redirect observed and no settlement |
| `pay-1005` | Failed online payment |
| `pay-1006` | Delayed online payment |
| `pay-1007` | Uncertain cash on delivery payment with `col-1007` short collection and open `disc-1007` |
| `pay-1008` | Reconciled cash on delivery payment |
| `asn-1001-a` | Unassigned CareU managed delivery |
| `proof-1003` | Existing proof placeholder for a CareU managed shipment |

Persona scope and reason rules:

| Role key | Visible area ids | Allowed actions | Read only |
|---|---|---|---|
| `platform_admin` | all areas | all actions | false |
| `catalogue_pricing` | none | none | true |
| `inventory_procurement` | none | none | true |
| `delivery_operations` | `hub`, `orders`, `delivery` | `advance_shipment`, `assign_delivery`, `reassign_delivery`, `record_proof` | false |
| `customer_support` | `hub`, `orders` | none | true |
| `finance_settlements` | `hub`, `orders`, `payments`, `cod` | `reconcile_payment`, `record_cod_collection`, `record_cod_remittance`, `resolve_cod_discrepancy` | false |

`opsActionAllowed` requires both area access and action membership. `advance_shipment` belongs to orders, `reconcile_payment` belongs to payments, the three cash actions belong to cod, and the remaining actions belong to delivery. Fixture history labels some past cash events with `persona-platform-delivery`, but current action guards grant cash actions only to `platform_admin` and `finance_settlements`. Those labels are history, not permission.

| Action | Allowed reason codes |
|---|---|
| `advanceShipment` | `shipment_progress`, `other` |
| `reconcilePayment` | `payment_verification`, `other` |
| `recordCodCollection` | `cash_collection`, `other` |
| `recordCodRemittance` | `cash_remittance`, `other` |
| `resolveCodDiscrepancy` | `cash_adjustment`, `other` |
| `assignDelivery` | `delivery_assignment`, `other` |
| `reassignDelivery` | `delivery_reassignment`, `other` |
| `recordProof` | `proof_recorded`, `other` |

Persistence and policy keys:

- `OPS_STORAGE_KEY` is `careu.prototype.admin-operations-v1` and `OPS_STORAGE_VERSION` is `1`.
- `OpsStoredState` is `OpsDataState` plus `personaId`. Persisted fields are `personaId`, `orders`, `shipments`, `payments`, `collections`, `remittances`, `discrepancies`, `assignments`, `proofs`, and `activity`.
- Hydration is manual with `skipHydration: true`. `storedOpsStateSchema` validates persisted data and corrupt state falls back to fixtures. A persona outside `PLATFORM_PERSONA_IDS` becomes `null`. `resetForPersona` restores fixtures for a platform persona, and `clear` restores fixtures with no persona.
- Rendered policy kinds are `separation`, `browserRedirect`, `careuOwnedCod`, `noTax`, `firstPartyNoCommission`, `noCourierApi`, `snapshots`, `feeBearer`, `returnWindow`, `refundWindow`, and `payoutCadence`. The hub renders all except `refundWindow`. Orders and order detail render `separation`, `snapshots`, `noTax`, `firstPartyNoCommission`, `returnWindow`, and `refundWindow`. Payments render `browserRedirect`, `separation`, and `snapshots`. Cash on delivery renders `careuOwnedCod`, `separation`, and `payoutCadence`. Delivery renders `noCourierApi`, `separation`, and `snapshots`.
- `freeDeliveryThreshold` and `pendingTitle` exist in both catalogs but have no `OpsPolicyList` call site. They are catalog only and must not be described as visible badges.

Prototype switcher shortcuts:

| Shortcut id | Href | Suggested persona id |
|---|---|---|
| `platform-admin-orders` | `/admin/orders` | `platform-delivery` |
| `platform-ops-hub` | `/admin/orders` | `platform-admin` |
| `platform-ops-orders` | `/admin/orders/orders` | `platform-admin` |
| `platform-ops-orders-filtered` | `/admin/orders/orders?status=shipped&filter=cod&sort=reference&page=1` | `platform-admin` |
| `platform-ops-order-detail` | `/admin/orders/orders/order-1001` | `platform-admin` |
| `platform-ops-payments` | `/admin/orders/payments` | `platform-finance` |
| `platform-ops-payment-pending` | `/admin/orders/payments/pay-1004` | `platform-finance` |
| `platform-ops-payment-uncertain` | `/admin/orders/payments/pay-1007` | `platform-finance` |
| `platform-ops-cod` | `/admin/orders/cod` | `platform-finance` |
| `platform-ops-cod-discrepancy` | `/admin/orders/cod/shp-1007-a` | `platform-finance` |
| `platform-ops-delivery` | `/admin/orders/delivery` | `platform-delivery` |
| `platform-ops-delivery-unassigned` | `/admin/orders/delivery/shp-1001-a` | `platform-delivery` |
| `platform-ops-delivery-proof` | `/admin/orders/delivery/shp-1003-a` | `platform-delivery` |
| `platform-ops-support-read-only` | `/admin/orders/orders` | `platform-ops-support` |
| `platform-ops-catalog-no-access` | `/admin/orders` | `platform-catalog` |
| `platform-ops-inventory-no-access` | `/admin/orders` | `platform-inventory` |
| `platform-ops-delivery-no-access` | `/admin/orders/payments` | `platform-delivery` |
| `platform-ops-empty` | `/admin/orders?scenario=empty` | `platform-admin` |
| `platform-ops-loading` | `/admin/orders?scenario=loading` | `platform-admin` |
| `platform-ops-error` | `/admin/orders?scenario=error` | `platform-admin` |
| `platform-ops-success` | `/admin/orders/orders?scenario=success` | `platform-admin` |
| `platform-ops-stale` | `/admin/orders/payments/pay-1004?scenario=stale` | `platform-finance` |
| `platform-ops-validation` | `/admin/orders/cod/shp-1007-a?scenario=validation` | `platform-finance` |
| `platform-ops-not-found` | `/admin/orders/orders/order-missing` | `platform-admin` |
| `platform-ops-unknown-scenario` | `/admin/orders?scenario=not_a_scenario` | `platform-admin` |

**State transitions** (prototype display states only):

| Subject | Transition | Trigger | Result |
|---|---|---|---|
| Shipment | pending to packed to shipped to out for delivery to delivered | Operations user advances a simulated step | Store status changes and one history event is appended |
| Shipment | cancelled, returned, or partial action | Not available in this journey | Seller shipment views carry the capability guidance while policy is pending |
| Payment | pending to settled | Verified reconciliation with reference, reason, and allowed reason code | Payment status changes, browser redirect alone never triggers it |
| Payment | delayed to reconciled | Reasoned reconciliation with reference | Reconciled status and one activity event |
| Payment | uncertain to reconciled | Local simulated reconciliation with reference and reason | Mock status changes only, no backend rule is approved |
| Payment | failed, settled, and reconciled | Any further reconciliation attempt | Terminal conflict with no state change and no duplicate event |
| Cash on delivery | collected to courier held to remitted | CareU collection and remittance actions recorded | Lifecycle advances with amount, actor, and reference |
| Cash discrepancy | open to resolved | Reasoned and evidenced adjustment | Discrepancy resolved, no automatic seller debt or expense classification |
| Delivery | unassigned to assigned, reassignment keeps assigned, then proof recorded | Manual assign or reassign, then proof | Assignment history and proof placeholder recorded locally |
| Every sensitive record | active to terminal | Final action recorded | Repeat action refused with a notice and no duplicate event |

**API surface**:

No HTTP endpoint or server action is added. The route pages use typed getters, and the browser store exposes typed actions.

| Surface | Kind | Key inputs | Key outputs | Prototype access | Key errors or states |
|---|---|---|---|---|---|
| `/admin/orders` | Page | scenario query value | Hub cards, quick links, attention list, activity | Admin, delivery operations, finance, support | Gate, no access, empty, loading, error |
| `/admin/orders/orders` and `/admin/orders/orders/[id]` | Page | scenario, status, filter, page, id | `OpsListPage<MockAdminOrderView>` and order detail | Admin, delivery operations, finance, support read only | Not found, invalid page, unknown scenario, stale notice |
| `/admin/orders/payments` and `/admin/orders/payments/[id]` | Page | scenario, status, page, id | `OpsListPage<MockAdminPaymentView>` and payment detail | Admin, finance | Not found, terminal conflict, validation |
| `/admin/orders/cod` and `/admin/orders/cod/[id]` | Page | scenario, status, page, id | `OpsListPage<OpsCodRow>` and cash on delivery detail | Admin, finance | Not found, invalid reason, amount mismatch, duplicate reference, terminal conflict |
| `/admin/orders/delivery` and `/admin/orders/delivery/[id]` | Page | scenario, status, page, id | `OpsListPage<OpsDeliveryRow>`, shipment detail, proof view | Admin, delivery operations | Not found, seller managed forbidden, reassignment conflict, validation |
| Operations getters | Sync functions in `lib/mock/platform-admin/operations/` | scenario, status, filter, page, id, locale | Typed pages, `buildStatusTabs` arrays, details, hub derivations, scope helpers | Prototype UI only | Unknown id returns null, unknown scenario falls back to default |
| `OpsAreaGate` | Component in `components/admin/operations/` | active persona, area id | Area view or no access view | Prototype UI only | No access from `OPS_PERSONA_SCOPES` |
| `advanceShipment` | Store action | `shipmentId`, `nextStatus`, `reasonCode`, `reason`, `locale`, optional `stale` | `OpsResult<MockAdminShipmentView>` | Admin, delivery operations | Conflict, invalid, not found, stale |
| `reconcilePayment` | Store action | `paymentId`, `verificationReference`, `targetStatus`, `reasonCode`, `reason`, `locale`, optional `stale` | `OpsResult<MockAdminPaymentView>` | Admin, finance | Terminal conflict, invalid target, forbidden, not found, stale |
| `recordCodCollection` | Store action | `shipmentId`, `reference`, `amountBdt`, `holderKind`, `evidenceLabel`, `reasonCode`, `reason`, `locale`, optional `stale` | `OpsResult<MockAdminCodCollection>` | Admin, finance | Cash required, duplicate reference, terminal, invalid, not found |
| `recordCodRemittance` | Store action | `shipmentId`, `destinationReference`, `amountBdt`, `method`, `reasonCode`, `reason`, `locale`, optional `stale` | `OpsResult<MockAdminCodRemittance>` | Admin, finance | Amount mismatch, duplicate reference, not found, invalid, terminal |
| `resolveCodDiscrepancy` | Store action | `discrepancyId`, `adjustmentAmountBdt`, `evidenceLabel`, `reasonCode`, `reason`, `locale`, optional `stale` | `OpsResult<MockAdminCodDiscrepancy>` | Admin, finance | Terminal, invalid evidence, invalid amount, not found |
| `assignDelivery` and `reassignDelivery` | Store actions | `shipmentId`, `assigneeLabel`, `assigneeKind`, `scheduledAtLabel`, `reasonCode`, `reason`, `locale`, optional `stale` | `OpsResult<MockAdminDeliveryAssignment>` | Admin, delivery operations | Seller managed forbidden, conflict, invalid, not found |
| `recordProof` | Store action | `shipmentId`, `recipientLabel`, `confirmation`, optional `photoLabel` and `signatureLabel`, `reasonCode`, `reason`, `locale`, optional `stale` | `OpsResult<MockAdminProofRecord>` | Admin, delivery operations | Confirmation false, missing assignment, terminal, invalid, not found |
| `resetForPersona` and `clear` | Store actions | persona id or none | Fixture state with persona id set or null | Prototype UI only | Non platform persona resets to null |
| Prototype shortcut config | Typed config in `lib/prototype/config.ts` | none | The exact shortcut set named above | Prototype only | Suggested persona or existing gate controls entry |

**Value sourcing** (every value an acceptance criterion needs names its source):

| Action | Value produced or displayed | Source |
|---|---|---|
| Open hub | Summary counts, attention items, recent activity | `buildOpsHubSummary`, `getOpsAttentionItems`, `getRecentOpsActivity` over fixtures and current store events |
| Render orders queue | Order number, status, placed time, amount, tabs, counts | `getOrderPage`, `buildStatusTabs`, `OPS_PAGE_SIZE`, `MockAdminOrderView` fixtures, and URL parsers |
| Render shipment detail | Item title, variant, quantity, unit price, line total, delivery fee | `getShipmentsForOrder` and `MockAdminOrderItemSnapshot` plus `MockAdminShipmentView` fixtures, never live catalogue |
| Show payment and fulfilment | Payment status and shipment status | `MockAdminPaymentView.status` and `MockAdminShipmentView.status`, shown separately |
| Reconcile payment | Verification reference, reason code, reason, target status | `ReconcilePaymentInput`, zod schema, reference pattern, action reason rules, and the transition table above |
| Show cash on delivery | Collection, holder, remittance, discrepancy, evidence label, status | `buildCodRows` over collection, remittance, discrepancy fixtures and store records |
| Resolve discrepancy | Adjustment amount, evidence label, reason code, reason | `ResolveCodDiscrepancyInput`, zod schema, and `bdtToPoisha`, never an automatic seller debt calculation |
| Show delivery assignment | Method, assignee label and kind, schedule, tracking, history | `buildDeliveryRows`, assignment fixtures, validated forms, and store events. Forms accept only `careu_staff` and `courier` |
| Show proof of delivery | Confirmation, recipient, placeholder labels, timestamp, identity | `RecordProofInput`, proof schema, `opsText`, and literal fallback keys `operations.proof.photoPlaceholder` and `operations.proof.signaturePlaceholder` |
| Record any action | Actor persona, time label, reason code, reason, subject | Active persona from `usePrototypeSession`, `formatTimeLabels` with Intl in both locales, validated form input, and the action to subject map in `operations-store.ts` |
| Show role view | Visible areas, allowed actions, read only state, no access | `OPS_PERSONA_SCOPES`, `roleKeyForPlatformPersona`, `opsActionAllowed`, and `OpsAreaGate` |
| Show pending policy values | Unconfirmed labels and confirmed boundaries | `OpsPolicyList` call sites and `Admin.operations.policy.*` messages in both catalogs. `freeDeliveryThreshold` and `pendingTitle` are catalog only |
| Show scenario state | Default, empty, loading, error, success, stale, validation | `parseOpsScenario`, `OPS_SCENARIOS`, `withScenario`, and unknown values fall back to default |
| Format money | Integer BDT poisha display | `OpsMoney` decimal strings from fixtures and `bdtToPoisha` for form amounts |
| Build queue links | Scenario, status, filter, page, and sort | `parseOpsScenario`, `parseOpsOrderStatus`, `parseOpsPaymentStatus`, `parseOpsCodStatus`, `parseOpsDeliveryStatus`, `parseOpsFilter`, `parseOpsSort`, and `parseOpsPage` |
| Show metadata | Locale aware title, description, noindex robots | Existing admin metadata conventions from spec 0012 and spec 0014 |
| Reset scenario state | Active persona and stored records | `resetForPersona`, `clear`, and `fixtureState` |
| Show shortcuts | Exact switcher ids, hrefs, suggested personas | `lib/prototype/config.ts`, lines 372 to 396 |

**Key invariants**:

- No Prisma query, HTTP call, server action, real auth decision, real audit row, or backend write is introduced by this journey.
- Payment status, fulfilment status, and cash on delivery status remain separate on every surface.
- `failed`, `settled`, and `reconciled` payments are terminal. A browser redirect never proves payment. Verification reference and reason are required before a simulated settlement or reconciliation.
- CareU owns the full cash on delivery workflow. No seller collection, remittance, reconciliation, or cash disbursement action appears.
- A cash shortage stays an open review item until a reasoned and evidenced adjustment resolves it.
- Order lines and money values are historical snapshots from fixtures and are never recomputed.
- All money is integer BDT poisha. No tax charge is applied, and no first party sale carries seller commission or payout liability.
- Proof of delivery is a label only. There is no upload, file URL, signed link, or real document in the store.
- `OpsListPage` has no `tabs` field. Status tabs come only from `buildStatusTabs`.
- Every sensitive action needs an allowed reason code and a reason, and appends one local activity event. Terminal records refuse repeat actions.
- Store records are scoped to the active persona and reset on persona change. No auth token, payment secret, account detail, or real personal data is stored.
- Admin routes are private prototype surfaces with noindex metadata and no sitemap entry.

**Security model**:

This feature adds no protected backend operation. The prototype gate and persona scope map rehearse policy and are never a server access boundary. Customer and seller order data here is mock only. No real payment credential, verification document, bank detail, wallet detail, or delivery file is shown or stored. Proof of delivery and cash evidence are labels without file URLs. In the real system these records are financial and personal data, so backend wiring features 25 through 28 must resolve the server session, check ownership or permission on every read and write, enforce separation of finance and delivery duties, and append durable audit records. That work is outside this prototype.

**Configuration required**:

None. No new environment variable, credential, or third party account is needed.

**Critical test scenarios** (each maps to an acceptance criterion in `## Requirements`):

- Happy path: open the hub, advance a shipment step, reconcile a pending online payment with a reference, record a CareU cash collection, assign delivery, view proof, and confirm the activity list, verifies **AC-1**, **AC-3**, **AC-5**, **AC-6**, **AC-8**, **AC-16**.
- Failure case: submit a reconciliation without a reference, a cash adjustment without evidence, a reassignment on a seller managed shipment, a skipped shipment step, and a duplicate terminal action, then confirm inline errors and no store change, verifies **AC-3**, **AC-5**, **AC-7**, **AC-8**, **AC-11**, **AC-14**.
- State case: open unknown id, invalid page, unknown scenario, empty queue, stale notice, validation error, and a corrupt stored state schema, verifies **AC-2**, **AC-12**, **AC-14**.
- Auth and permission: platform admin sees all flows, delivery operations cannot reconcile payments or touch cash, finance cannot assign delivery, support gets read only order views, other personas get no access from the scope map, and a guest gets the gate, verifies **AC-10**.
- Policy boundary: confirm every rendered pending value is unconfirmed, confirm the two catalog only keys are not described as visible, no tax charge appears, no seller cash action appears, a shortage is only an open item, an uncertain cash on delivery payment starts as an open review item, and a browser redirect never settles a payment, verifies **AC-5**, **AC-7**, **AC-13**.
- Prototype boundary: no network call, no Prisma call, bilingual strings, integer BDT, noindex routes, persona reset, and exact persisted key and version, verifies **AC-12**, **AC-15**.
- Contract case: assert exact enums, result envelope, error codes, message keys, storage key and version, persona action rules, reason code rules, status tab shape, shortcut ids, and policy call sites, verifies **AC-10**, **AC-12**, **AC-13**, **AC-14**, **AC-16**.

## Build plan

Build approach: **Facade**. Stand up the hub and one thin order to delivery thread first, then thicken each work area on the same contract, then finish states and boundaries. No migration is part of this build.

- [x] 1. Add operations mock contracts, seeded fixtures, localized text, getters, scenario helpers, `OpsPersonaScope`, zod action schemas, and a separate versioned Zustand store with persona reset and corrupted state fallback. Do not add a Prisma migration, satisfies **AC-12**, **AC-13**, **AC-14**, **AC-15**.
- [x] 2. Build the operations hub and the orders queue and detail thread with `buildStatusTabs`, URL bound pagination, immutable snapshots, per shop shipments, status history, linear simulated shipment steps, and no cancel or return action, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-16**.
- [x] 3. Build the payments queue and detail with the full status set including reconciled, event history, reasoned reconciliation with a verification reference for online payments, and an open review view for the uncertain cash on delivery fixture, satisfies **AC-4**, **AC-5**, **AC-11**.
- [x] 4. Build the cash on delivery board and detail with collection, courier held, remittance, open discrepancy, evidenced resolution, and CareU ownership wording, satisfies **AC-6**, **AC-7**, **AC-11**, **AC-13**.
- [x] 5. Build the delivery board, manual assignment and reassignment, tracking fields, proof placeholders, and assignment history with no courier call, satisfies **AC-8**, **AC-9**, **AC-11**.
- [x] 6. Apply the persona scope map and `OpsAreaGate`, activity history, validation and recovery, scenario states from default through validation, no access from persona scope, not found from id resolution, English and Bangla messages, noindex metadata, switcher shortcuts, and a no backend boundary pass, satisfies **AC-10**, **AC-11**, **AC-12**, **AC-14**, **AC-15**, **AC-16**.

## Consequences

**Positive**:

- Reviewers get one believable path from order to delivery before backend wiring begins.
- Payment, fulfilment, and cash on delivery stay separate in both data and screen language.
- CareU ownership of cash on delivery is rehearsed early, so seller cash handling cannot creep into the prototype.
- Pending business rules stay labeled where they render and catalog only where they do not, so approval does not accidentally turn a placeholder into policy.
- One store, one scope map, and one named contract make the four work areas consistent and easy to reset.

**Negative / tradeoffs**:

- State lives only in the browser and resets when the persona changes.
- Simulated actions do not prove concurrency, idempotency under real retries, or callback verification.
- Four work areas with queue and detail surfaces add more routes and state coverage than a single workbench.
- Strict persona separation adds no access states and extra scope wiring.
- The full canonical contract is longer than a short UI brief, but it stops a builder from inventing smaller enums, roles, or result shapes.
- The prototype can drift from real rules if backend wiring does not reproduce this contract deliberately.

**Neutral**:

- No schema change, migration, environment variable, credential, or new dependency is introduced.
- The generic `/admin/orders` landing is replaced by a dedicated hub and four work areas.
- New mock files sit beside the existing platform admin mocks and store files.

## Follow-up

- Run the reviewer checklist in `verify.md` before this feature is marked done. The automated checks pass, but the manual journey is still unexecuted.
- Design the real order, payment, cash on delivery, and delivery backend wiring after the UI approval checkpoint. Callback verification, reconciliation, and server side authorization belong there.
- Define the uncertain cash on delivery reconciliation rule during backend wiring. The prototype uses one reasoned verification form for every mutable payment status, and the uncertain cash on delivery fixture is only an open review item until a reviewer uses that local form.
- Confirm the pending policies before backend wiring: delivery fee bearer and free delivery threshold, return and refund windows, payout cadence, and any rate or threshold shown as unconfirmed here. Remove or render the unused `Admin.operations.policy.freeDeliveryThreshold` and `pendingTitle` keys so the catalogs carry no dead policy text.
- Keep the canonical contract, the `/admin/orders` hub, route metadata, prototype shortcut config, and persona scope map current as the remaining Phase 3 admin journeys land.
- Add the client store and validation conventions, including the `zod` action schemas, to `lib/store/AGENTS.md` with a one line pointer in root `AGENTS.md`, instead of repeating area specific rules in the root file.
- Read the relevant Next 16 guide under `node_modules/next/dist/docs/` before wiring the real backend routes, as required by root `AGENTS.md`.
- Replace prototype gates, browser state, and local activity events with server enforced access, durable records, and append only audit trails in backend wiring features 25 through 28.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
