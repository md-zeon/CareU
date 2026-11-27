# 0013d. Seller orders, fulfillment, and delivery journey

## Summary

This child covers scope feature 16. It turns seller order management into a clickable prototype with order lists, shipment details, fulfillment steps, delivery fields, and proof of delivery views. Reviewers can follow one shop shipment through its status history while payment, fulfillment, and cash on delivery ownership stay visually separate. No step changes real stock, payment, or delivery state.

## Requirements

**User stories**:

1. As a reviewer, I want seller order and shipment lists so that I can judge how a seller works through daily orders.
2. As a seller user, I want shipment detail and fulfillment steps so that I can see the status story and history behind one order.
3. As a reviewer checking policy, I want delivery and cash on delivery views that show CareU ownership so that seller cash handling is never implied.

**Acceptance criteria** (the contract, each criterion is independently checkable):

1. **AC-1**: Shipment and order list screens are scoped to the active mock shop and persona, with detail views reachable from the list, while a guest sees the existing sign in required prototype gate.
2. **AC-2**: Shipment detail shows immutable order line snapshots, one shipment per shop in a multi seller order, and separate payment and fulfillment status fields from the accepted mock order model.
3. **AC-3**: Fulfillment screens simulate pending, packed, shipped, out for delivery, delivered, cancelled, and returned states, with status history and partial fulfillment, partial cancellation, partial return, and partial refund views that stay read only where policy is pending.
4. **AC-4**: Delivery views show seller managed and CareU managed shipments, manual assignment to staff or courier for CareU managed deliveries, tracking fields, and destination wording, with no courier API call.
5. **AC-5**: Proof of delivery capture views show confirmation, recipient name, optional photo or signature placeholders, timestamp, and staff or courier identity, with no upload, real file URL, or signed link.
6. **AC-6**: Cash on delivery status appears under CareU ownership with seller view only wording, pending return and refund values are visibly unconfirmed, all states are reachable, strings are translated in `en` and `bn`, routes are noindex, and switcher shortcuts point to each key screen.

## Decision

**Chosen option**: Use the accepted `MockOrder`, `MockShipment`, `MockOrderItem`, `MockPayment`, and `MockCodView` contracts, add seller side filtering getters, and keep step changes in a versioned browser store.

This keeps the seller view aligned with the customer order and tracking prototype while preserving the separation between payment, fulfillment, and money ownership.

**Implementation skills**: `zustand-persist-state` (project skill, `.agents/skills/zustand-persist-state/`) · `nextjs-zustand` (project skill, `.agents/skills/nextjs-zustand/`)

## Feature design

**Data model sketch**:

| Entity | Source | Fields added or used | Rules |
|---|---|---|---|
| `MockOrder` | `lib/mock/orders/types.ts` | `orderNumber`, `placedAt`, `overallStatus`, `paymentMethod`, money snapshot fields, `currency` | One order can have several shipments, one per shop |
| `MockShipment` | `lib/mock/orders/types.ts` | `orderId`, `shopId`, `status`, `trackingCode`, `deliveryFeeBdt`, `proofOfDeliveryRef`, `statusHistory` | Status history is append only in fixtures and simulated in browser storage |
| `MockOrderItem` | `lib/mock/orders/types.ts` | `shipmentId`, `listingId`, `variantId`, title snapshot, quantity, price snapshot | Snapshots are never rewritten in the prototype |
| `MockPayment` | `lib/mock/orders/types.ts` | `method`, `status`, `amountBdt`, `reference` | Payment status is shown separately from fulfillment status |
| `MockCodView` | `lib/mock/orders/types.ts` | `collectionStatus`, `amountBdt`, `notes` | CareU owns collection and reconciliation, seller view is status only |
| `MockDeliveryAssignment` | `lib/mock/platform/types.ts` | `shipmentId`, `assigneeLabel`, `status`, `scheduledAt`, `updatedAt` | CareU managed delivery shows manual assignment only |
| Fulfillment store | new in `lib/store/seller/` | persona id, shop id, shipment id, simulated status step, proof draft, reason note | Versioned, reset on persona change, no backend or stock effect |

**State transitions**:

| State | Trigger | Result |
|---|---|---|
| pending | shipment opened | available next steps depend on fixture status and shop role |
| packed or shipped | seller advances a simulated step | local status view and history entry added in browser store |
| out for delivery | delivery assignment view used | manual assignee label, no courier request |
| delivered | proof view completed | proof fields stored locally as a mock record only |
| cancelled or returned | scenario selected | explanatory status view and read only partial action guidance |
| refund pending | scenario selected | status view with unconfirmed policy marker and no money effect |

**API surface**:

| Surface | Kind | Key inputs | Key outputs | Access | Key errors or states |
|---|---|---|---|---|---|
| `getMockSellerShipments(shopId, options)` | sync getter | shop id, optional `scenario` | shipment list with order context | prototype UI only | empty, loading, error, unknown scenario fallback |
| `getMockSellerShipmentById(id, options)` | sync getter | shipment id, optional `scenario` | shipment, order, and items or null | prototype UI only | not found view |
| `getMockDeliveryAssignments(shipmentId)` | sync getter | shipment id | assignment history | prototype UI only | unassigned view |
| `getMockCodViewsForShipment(shipmentId)` | sync getter | shipment id | cash on delivery status views | prototype UI only | no collection view when not applicable |
| `useSellerFulfillmentStore` | versioned browser store | persona id, shop id, shipment id, step, proof draft | simulated fulfillment and proof records | browser only | invalid stored data resets, persona change clears scope |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Show shipment list | Order number, shop, status, placed at, delivery fee | `MockShipment` joined to `MockOrder` fixtures by stable ids |
| Show order lines | Title snapshot, quantity, unit price, line total | `MockOrderItem` fixture fields, never recalculated from live catalogue |
| Show payment and fulfillment | Payment status and shipment status | `MockPayment.status` and `MockShipment.status` shown as separate fields |
| Show delivery method | Seller managed or CareU managed label | Shop type and delivery fixture fields, with manual assignment from `MockDeliveryAssignment` |
| Show proof fields | Confirmation, recipient name, photo or signature placeholder, timestamp, identity | `MockShipment.proofOfDeliveryRef`, assignment label, and local proof draft |
| Show cash on delivery | Collection and remittance status | `MockCodView` fixtures with static CareU ownership copy, never a seller action |
| Show partial action guidance | Eligibility and deadline wording | Status fixtures plus explicit unconfirmed policy markers, never an invented window |
| Persist steps | Simulated status step, history note, proof draft | Versioned store with manual rehydration and persona reset |

**Key invariants**:

1. No real payment settlement, refund, stock decrement, delivery assignment, courier call, or file upload occurs.
2. Payment status and fulfillment status remain separate on every detail surface.
3. Order lines and money values are historical snapshots from fixtures and are never recomputed.
4. CareU owns the full cash on delivery workflow, and seller screens never offer collection, remittance, or reconciliation actions.
5. Partial fulfillment, cancellation, returns, and refunds are capability views only, with pending policy values visibly unconfirmed.
6. All labels are translated in `en` and `bn`, money is integer BDT, and seller routes are noindex.

**Security model**:

Prototype only. Shipment detail is gated by the persona gate for review purposes and is not a server authorization boundary. Proof of delivery placeholders carry no real file reference. Real ownership checks belong to backend wiring feature 27.

**Configuration required**:

None.

**Critical test scenarios**:

1. Happy path: a seller user opens a shipment, advances a step, records a mock proof view, and sees the history after refresh, verifies **AC-1**, **AC-3**, **AC-5**.
2. Failure case: a not found shipment, empty list, and unknown scenario all render intended states, verifies **AC-1**, **AC-6**.
3. Boundary: a multi seller order shows only the active shop shipment, cash on delivery shows status only, partial refund wording is unconfirmed, and a guest sees the sign in required gate, verifies **AC-2**, **AC-4**, **AC-6**.

## Build plan

Build approach: **Facade**. Lead with lists and detail, then add simulated fulfillment and delivery views.

1. [x] Add shipment, order context, delivery assignment, and cash on delivery getters plus the versioned fulfillment store, satisfies **AC-1**, **AC-2**.
2. [x] Build shipment lists and detail screens with snapshots, status history, and separate payment status, satisfies **AC-1**, **AC-2**, **AC-3**.
3. [x] Build fulfillment step views, partial action views, and delivery assignment screens, satisfies **AC-3**, **AC-4**.
4. [x] Build proof of delivery placeholders and cash on delivery status views, then run the scenario, bilingual, noindex, and switcher shortcut pass, satisfies **AC-5**, **AC-6**.

## Consequences

**Positive**: sellers can review the full order to delivery thread before any real fulfillment work is wired.
**Negative / tradeoffs**: simulated steps can drift from real status rules if later wiring ignores the accepted model; proof placeholders do not validate real delivery evidence.
**Neutral**: no schema change, migration, or new dependency.

## Follow-up

1. [ ] Confirm the final return and refund policy details before backend wiring.
2. [x] Register every order, delivery, and cash on delivery scenario in `prototypeJourneyShortcuts`.

Inline rationale: the order and shipment fixtures already carry the required snapshots and status separation, so this journey is a seller side view over accepted records.
