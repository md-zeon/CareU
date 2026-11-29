# 0018. Platform returns, refunds, disputes, support, and settlements journey

**Date**: 2026-11-29
**Status**: Accepted
**Code**: `lib/mock/platform-admin/returns-support/`, `lib/store/admin/returns-support-*`, `lib/store/account/return-requests.ts`, `components/admin/returns-support/`, `components/storefront/account/ReturnRequestPanel.tsx`, `app/[locale]/(admin)/admin/returns-support/`, `tests/returns-support-prototype.test.ts`

## Summary

This feature prototypes the platform screens for returns, refunds, disputes, support cases, seller balances, and payout batches. A reviewer can follow one return from a customer request through review, refund, dispute impact, and a payout batch. Everything runs on typed mock data in versioned browser stores, so the screens can be approved before real authorization, database writes, payments, or payouts are wired. Support and finance work stay visibly separate, and every unapproved business value stays marked as pending.

## Requirements

**User stories**:

- As a product reviewer, I want to reach returns support work from the admin shell so that I can approve the resolution experience before backend wiring.
- As a finance reviewer, I want refund, balance, and payout views that keep money snapshots and outcomes distinct so that no prototype action looks like a real transfer.
- As a support reviewer, I want dispute and support case work with both explanations and history so that I can judge the resolution flow without entering finance work.
- As a signed in customer, I want to request a return from my own order so that I can see the handoff into the platform review queue.
- As a reviewer checking policy, I want pending rules shown as pending so that no deadline, fee, threshold, or commission value is invented.

**Acceptance criteria** (the contract, each criterion is independently checkable):

- **AC-1**: A mock platform user can enter from the admin shell and see a hub at `/admin/returns-support` with summary cards, quick links to the six work areas, an attention list, recent activity, and a visible prototype only label. Finance personas get a money emphasis and support personas get a case emphasis, while platform admin sees all areas.
- **AC-2**: The six work areas have list routes and stable id detail routes under `/admin/returns-support`. Each queue has status tabs, simple filters, URL bound page value that falls back to page 1, and the shared scenario query. An unknown id shows a typed not found view.
- **AC-3**: A signed in mock customer can choose one item from their own order at `/account/orders/[orderNumber]`, give a reason and description, and submit a return request. Foreign or unknown order and item input gives a typed not found state with no prefill. A valid submit creates the shared return view with status `REQUESTED` and shows a success link carrying the stable return id.
- **AC-4**: The same stable return id resolves in the customer panel and the admin return detail. Cross links open the matching route and suggest the correct prototype persona. A customer submit changes only the shared fixture view plus the customer persona draft, never another persona's local review state.
- **AC-5**: Returns show `REQUESTED`, `UNDER_REVIEW`, `APPROVED`, and `REJECTED`. A decision action accepts approve or reject with a reason code and a written reason. A repeat action on `APPROVED` or `REJECTED` returns a conflict, keeps the original status, and appends no duplicate event.
- **AC-6**: Refund views show the captured order or item amount as an integer BDT poisha string and never recompute a policy based amount. Refunds show `REQUESTED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`, `PROCESSING`, `COMPLETED`, and `FAILED`. The method label uses confirmed wording only, and a transaction reference is required when moving to `PROCESSING` or `COMPLETED`.
- **AC-7**: Dispute detail shows the customer explanation, seller explanation, evidence labels, order and item history, decision reason, resolution, money impact, and eligibility impact. Disputes show `OPEN`, `UNDER_REVIEW`, `RESOLVED`, `REJECTED`, and `CANCELLED`. An unresolved dispute blocks only the affected shop and items, with no freeze on unrelated sellers in the same order.
- **AC-8**: Support case detail shows category, priority, status events, messages marked customer visible or internal, and resolution. Cases show `OPEN`, `IN_PROGRESS`, `WAITING_CUSTOMER`, `RESOLVED`, and `CLOSED`. Resolution requires a written reason, and no support action changes refund, balance, or payout state.
- **AC-9**: Seller balance views show the shop, a first party flag, available, pending, and blocked amounts, and eligibility entries. CareU first party shop never shows a seller balance or seller payout view. Eligibility is derived from refund state, dispute state, delivery state, and a pending return window marker using `PENDING`, `ELIGIBLE`, `BLOCKED`, `SETTLED`, and `VOID`, with no manual toggle and no invented window.
- **AC-10**: Payout batches show `DRAFT`, `PENDING_APPROVAL`, `APPROVED`, `PROCESSING`, `COMPLETED`, `PARTIAL`, and `FAILED`. Items show `PENDING`, `PROCESSING`, `PAID`, `FAILED`, and `CANCELLED`. Batch approval requires a reason, method, and destination reference, and moves a batch only to `APPROVED`.
- **AC-11**: A payout item outcome requires a transaction reference for `PAID` and a failure reason for `FAILED`. Mixed paid and failed items show `PARTIAL`. A failed item can be retried with a new transaction reference and one new event. No action moves real money or writes a real payout record.
- **AC-12**: Every state changing action returns a typed ok or error envelope with codes `invalid`, `forbidden`, `not_found`, `conflict`, and `stale`, plus field errors and message keys on validation failure. Invalid input blocks the local write and shows inline errors with entered values preserved.
- **AC-13**: Every sensitive action appends one local activity event with actor persona, action code, entity type and id, reason code, written reason, and a fixed time label. No action calls an HTTP endpoint, queries Prisma, starts a server action, writes a real audit row, sends a message, calls a courier, or creates a real stock, payment, cash, or money effect.
- **AC-14**: Platform admin sees every area and action. Finance sees the hub, returns, refunds, balances, and payouts, plus read only disputes. Customer support sees the hub, support cases, and disputes, plus read only returns and refunds. Delivery, catalogue, and inventory personas get the no access state. Guests and non platform personas see the existing sign in required gate, and an in scope platform persona without permission sees no access rather than a hidden action.
- **AC-15**: Admin review state persists in `careu.prototype.admin-returns-support-v1` and customer return drafts persist in `careu.prototype.customer-return-requests-v1`, each with version 1, skip hydration, manual rehydration, zod validation, normalized merge, typed selectors, corrupted state fallback to seeded fixtures, and reset when the active prototype persona changes.
- **AC-16**: Every surface shows pending markers for return window, refund window, return shipping cost, refund limits, cash on delivery refund method, payout cadence, payout minimum, commission rates, and tax treatment. No number, date, fee, threshold, or rate is shown as an approved policy. Tax is not applied. Confirmed labels state that CareU owns cash on delivery, sellers never collect or remit cash, and a shortage stays an open review item until a reasoned adjustment resolves it.
- **AC-17**: Every surface can show `default`, `empty`, `loading`, `error`, `success`, `stale`, `validation`, `not_found`, and `no_access` through the shared scenario query, with unknown values falling back to `default`. All visible strings exist in English and Bangla, money is integer BDT, admin routes carry noindex metadata and stay out of the sitemap, and no real personal data is stored in the browser.
- **AC-18**: A reviewer can complete the main thread from the admin shell, open the hub, open a return, decide a refund, inspect dispute impact, open seller balance, approve a batch, record an item outcome, and return to the hub with the activity list updated. The prototype switcher exposes shortcuts for platform admin, finance, support, customer, and each scenario state without leaking one persona's state into another.

## Decision

**Chosen option**: One Facade journey built on a typed mock contract, a shared return fixture with persona local overlays, two versioned client stores, schema aligned states, and local reasoned actions under the existing admin and account shells.

This keeps the six work areas connected for review while deferring every real financial, authorization, audit, and integration effect to backend wiring.

**Implementation skills**: `zustand-persist-state` (project skill, `.agents/skills/zustand-persist-state/`) · `nextjs-zustand` (project skill, `.agents/skills/nextjs-zustand/`) · `zod` (project skill, `.agents/skills/zod/`)

## Feature design

**Data model sketch**:

All fields below are prototype fields in typed mock contracts. Money is a decimal string of integer poisha. Time is a fixed label from a fixture or an action event helper.

| Entity | Required fields | Optional fields | Relationships and uniqueness |
|---|---|---|---|
| `ReturnRequest` | id, orderNumber, shipmentId, itemIds, shopId, customerPersonaId, reason, status, requestedBy, requestedAtLabel, fixtureKey | disputeId, overlayByPersona | One order has many returns. One return has one shop and one or more items. Stable id and fixture key are unique. |
| `RefundReview` | id, orderNumber, shipmentId, itemId, shopId, snapshotAmountPoisha, methodStatusLabel, status, reason, requestedBy, requestedAtLabel | returnRequestId, approvedBy, approvedAtLabel, transactionReference | Optional one to one with `ReturnRequest`. One order, shipment, item, and shop. Stable id unique. |
| `DisputeReview` | id, shopId, customerExplanation, sellerExplanation, evidenceLabels, status, eligibilityImpact, createdAtLabel | orderNumber, shipmentId, itemId, decisionReason, resolution, moneyImpactPoisha, resolvedBy, resolvedAtLabel | One shop. Optional order, shipment, and item. At most one open dispute per shop and item. Stable id unique. |
| `SupportCaseReview` | id, customerPersonaId, category, priority, status, subject, statusEvents, messages, createdAtLabel | orderNumber, itemId, shopId, resolution, resolvedAtLabel | One order context. Many status events and messages. Stable id unique. |
| `SellerBalanceView` | shopId, isFirstParty, availablePoisha, pendingPoisha, blockedPoisha, eligibilityEntries | none | One per shop. Many eligibility entries from order items and disputes. Shop id unique. |
| `PayoutBatchReview` | id, status, method, destinationRef, totalAmountPoisha, approvalReason, approvedBy, approvedAtLabel, items | processedAtLabel | One batch has many `PayoutItemReview` records. Stable id unique. |
| `PayoutItemReview` | id, batchId, shopId, amountPoisha, status | method, destinationRef, transactionReference, failureReason, processedAtLabel | One batch and one shop per item. Stable id unique. |
| `ActivityEvent` | id, actorPersona, actionCode, entityType, entityId, reasonCode, reason, timeLabel | none | Many per reviewed entity. Stable id unique. |
| `CustomerReturnDraft` | personaId, orderNumber, itemId, reason, description, savedAtLabel | none | One draft per persona and order. Composite key unique. |

**State transitions**:

- Return: `REQUESTED` to `UNDER_REVIEW`, then to `APPROVED` or `REJECTED`. The decision action accepts `REQUESTED` or `UNDER_REVIEW` and writes one terminal outcome. `UNDER_REVIEW` also appears in seeded fixtures.
- Refund: `REQUESTED` to `UNDER_REVIEW` to `APPROVED` to `PROCESSING` to `COMPLETED`, with `REJECTED` and `FAILED` as terminal branches. The decision action accepts a target status and requires a transaction reference for `PROCESSING` or `COMPLETED`.
- Dispute: `OPEN` to `UNDER_REVIEW` to `RESOLVED`, `REJECTED`, or `CANCELLED`. Resolution requires both explanations to remain visible and records decision reason, resolution, and eligibility impact.
- Support case: `OPEN` to `IN_PROGRESS` to `WAITING_CUSTOMER` to `RESOLVED` to `CLOSED`. A message can be customer visible or internal. `RESOLVED` and `CLOSED` are terminal for local edits.
- Payout batch: `DRAFT` to `PENDING_APPROVAL` to `APPROVED` to `PROCESSING`, then derived to `COMPLETED` when all items are paid, `PARTIAL` when outcomes differ, or `FAILED` when all items are failed. Approval writes only `APPROVED`.
- Payout item: `PENDING` to `PROCESSING` to `PAID` or `FAILED`, with `CANCELLED` available from `PENDING` with a reason. A failed item may be retried through `PROCESSING` to `PAID` with a new transaction reference and one new event.
- Balance eligibility is derived, not manually set. `PENDING` before delivery and while the return window marker is pending. `BLOCKED` while a dispute for that shop and item is unresolved or a related refund is not terminal. `ELIGIBLE` when no blocker remains. `SETTLED` when the linked payout item is paid. `VOID` when the order is cancelled.

**API surface**:

These are local client actions and typed getters, not HTTP endpoints. Every action checks the prototype persona scope before it changes state.

| Surface | Kind | Key inputs | Key outputs | Persona requirement | Key errors |
|---|---|---|---|---|---|
| `getReturnsSupportHub`, `getAreaQueue`, `getAreaDetail` | getter | area slug, id, page, filters, scenario | typed view with status, snapshots, history, policy notes | in scope platform persona | `not_found`, `no_access` |
| `submitCustomerReturn` | action | orderNumber, itemId, reason, description, personaId | shared return view with `REQUESTED`, success link id | signed in customer owner | `invalid`, `not_found`, `conflict` |
| `recordReturnDecision` | action | returnId, approve or reject, reasonCode, reason | updated return status, one activity event | finance or platform admin | `invalid`, `forbidden`, `conflict`, `stale` |
| `recordRefundDecision` | action | refundId, targetStatus, reasonCode, reason, transactionReference when required | updated refund status, one activity event | finance or platform admin | `invalid`, `forbidden`, `conflict`, `stale` |
| `resolveDispute` | action | disputeId, decision reason, resolution, eligibilityImpact, moneyImpactPoisha | terminal dispute, derived balance block update, one event | customer support or platform admin | `invalid`, `forbidden`, `conflict`, `stale` |
| `updateSupportCase` | action | caseId, targetStatus, optional message body, visibility, resolution reason | updated case, status event, optional message, one activity event | customer support or platform admin | `invalid`, `forbidden`, `conflict`, `stale` |
| `approvePayoutBatch` | action | batchId, reasonCode, reason, method, destinationRef | batch at `APPROVED`, one activity event | finance or platform admin | `invalid`, `forbidden`, `conflict`, `stale` |
| `recordPayoutItemOutcome` | action | itemId, paid or failed, transactionReference or failureReason, reasonCode | item status, derived batch status, one activity event | finance or platform admin | `invalid`, `forbidden`, `conflict`, `stale` |
| `resetForPersona` | action | personaId | store reset to seeded fixtures for that persona | any | none |

**Value sourcing**:

| Action or view | Value produced or displayed | Source |
|---|---|---|
| All admin actions | actor persona | `usePrototypeSession` persona id, mapped through `lib/prototype/config.ts` |
| All queues | status tabs and filters | typed status constants in the returns support contract |
| All queues and details | page and scenario | URL query parsed by the shared scenario helper, unknown values fall back to `default` |
| Return and refund detail | order, shipment, item, and shop context | stable ids in seeded fixtures and validated customer draft input |
| Customer return submit | owned item validation | mock orders owned by the active customer persona |
| Customer return submit | shared return id and `REQUESTED` status | seeded fixture key plus `CustomerReturnDraft` overlay |
| Cross links | matching admin and customer route | stable return id plus orderNumber from the same fixture |
| Refund detail | snapshot amount and currency | immutable mock order or item snapshot, never recalculated |
| Refund action | method status label | confirmed wording constant, no new refund policy value |
| Refund and payout actions | transaction reference | zod validated action input, required only where the spec says so |
| Dispute detail | customer and seller explanations, evidence labels | dispute fixture, preserved through every transition |
| Dispute action | eligibility impact and money impact | action input plus derived shop block from the unresolved dispute |
| Support case detail | message visibility | message fixture or validated action input |
| Balance view | available, pending, blocked amounts | seeded balance fixture plus derived eligibility status |
| Balance view | first party flag and shop scope | shop fixture, with the first party exclusion from spec 0001 |
| Payout batch | method, destination reference, approval reason | zod validated approval input |
| Payout batch status | `COMPLETED`, `PARTIAL`, or `FAILED` | derived from all `PayoutItemReview` statuses after approval |
| Every sensitive action | reason code and written reason | zod validated form input |
| Every activity event | fixed time label | local event helper, never the browser clock |
| Every pending marker | unconfirmed policy text | constant derived from the pending decisions in root `AGENTS.md` |
| Every error | message key and field errors | typed error envelope from the store, mirrored in both message catalogs |

**Key invariants**:

- Stable ids never change, and terminal actions never apply twice or append a duplicate event.
- All money is integer BDT poisha. No prototype action recomputes a historical amount.
- CareU first party shop never creates seller balance, seller payout, or commission views.
- One unresolved dispute blocks only its own shop and items.
- Support actions never change money state, and finance actions never change support case state.
- Customer return input is validated against owned items before any draft or shared view is created.
- Corrupted stored state falls back to seeded fixtures, and persona change resets all local overlays.
- Pending business values have labels only. No number, deadline, fee, threshold, or rate is implied.

**Security model**:

This is a prototype gate, not an access boundary. Server side authorization returns in later backend wiring features. The UI must still rehearse the recorded separation of duties: finance approves money actions, customer support resolves cases and disputes, platform admin sees all, and other platform roles get no access. Customer return input is checked against the active customer persona's owned order data. No real personal data, token, credential, payment record, payout record, or audit row is placed in browser storage.

**Configuration required**:

None.

**Critical test scenarios**:

- Happy path: customer submits a return, platform admin decides return and refund, support resolves a related dispute, finance approves a batch and records item outcomes, and the hub activity list updates, verifies **AC-3**, **AC-4**, **AC-5**, **AC-6**, **AC-7**, **AC-10**, **AC-11**, **AC-13**, **AC-18**.
- Validation and replay: an invalid refund amount input, a missing transaction reference, a repeat action on a terminal record, and a stale action each return a typed error with no duplicate event, verifies **AC-5**, **AC-6**, **AC-11**, **AC-12**.
- Ownership: a customer tries to return an item from another persona's order and receives not found with no prefill, verifies **AC-3**, **AC-4**.
- Persona separation: finance cannot resolve a support case, support cannot approve a refund, catalogue persona gets no access, guest gets sign in required, verifies **AC-8**, **AC-10**, **AC-14**.
- Store safety: corrupted stored state falls back to seeded fixtures and a persona switch clears local overlays, verifies **AC-15**.
- Policy guard: every pending marker appears without an invented value, first party has no seller payout view, and a dispute blocks only its own shop, verifies **AC-7**, **AC-9**, **AC-16**.
- Surface coverage: every work area renders default, empty, loading, error, success, stale, validation, not found, and no access states with mirrored English and Bangla strings and noindex admin metadata, verifies **AC-2**, **AC-17**.

## Build plan

- [x] 1. Add the typed returns support mock contract, seeded fixtures, shared return fixture, getters, scenario helpers, scope map, and stable ids under `lib/mock/platform-admin/returns-support/`, satisfies **AC-2**, **AC-4**, **AC-16**.
- [x] 2. Add the versioned admin store and customer return draft store with zod schemas, typed result envelopes, activity events, corrupted state fallback, persona reset, and focused Node tests, satisfies **AC-5**, **AC-6**, **AC-7**, **AC-8**, **AC-10**, **AC-11**, **AC-12**, **AC-13**, **AC-15**.
- [x] 3. Wire the admin area slug to an available hub, add nav and role scoped landings, add the route tree and noindex metadata, and add mirrored `Admin.returnsSupport` message keys, satisfies **AC-1**, **AC-14**, **AC-17**.
- [x] 4. Build the returns and refunds queues and details, then add the customer return panel to the signed in owner order detail and wire both directions of the stable id cross link, satisfies **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**, **AC-16**.
- [x] 5. Build the disputes and support workspaces with both explanations, evidence labels, status history, internal notes, and separated decision actions, satisfies **AC-7**, **AC-8**, **AC-14**.
- [x] 6. Build the balances and payouts workspaces with derived eligibility, first party exclusion, batch approval, item outcomes, and partial batch display, satisfies **AC-9**, **AC-10**, **AC-11**, **AC-16**.
- [x] 7. Add switcher shortcuts, complete the end to end thread, cover every scenario state, run the bilingual and integer BDT boundary pass, and finish the prototype test file, satisfies **AC-12**, **AC-13**, **AC-17**, **AC-18**.

No Prisma migration is part of this plan. The data model above is the target contract for later backend wiring, not a production schema change.

## Consequences

**Positive**:

- The reviewer can approve one connected resolution experience before any money or authorization behavior is built.
- States and field names align with the existing schema, so backend wiring does not need to reinterpret screenshot data.
- Finance and support rehearsal stays separate, which reduces the risk of carrying a wrong duty split into production.
- Pending policies stay visible without turning a prototype default into an unofficial business rule.

**Negative / tradeoffs**:

- Persona local overlays mean a customer submit is illustrated through a shared fixture rather than a real cross user queue update.
- Two stores add a small hydration and reset surface that must stay consistent with the prototype session.
- Six work areas make this a larger prototype than a single screen journey, and later backend wiring may still split the areas into separate milestones.
- No real audit trail means the activity list is rehearsal only and must never be treated as evidence.

**Neutral**:

- The existing `returns-support` area slug moves from placeholder to an available admin hub.
- Message catalogs gain a new `Admin.returnsSupport` namespace and an account return request namespace in both locales.
- Backend gates T6 refunds and T7 payouts remain skipped until their owning milestones replace them with real tests.

## Follow-up

- [ ] Design backend wiring for returns, refunds, disputes, support, and settlements after the prototype is approved, including real audit records, idempotency, server side authorization, and reconciled money effects.
- [ ] Keep every pending business policy unresolved until it is explicitly confirmed. Do not promote a prototype marker into a default rule.
- [ ] Replace the skipped T6 refunds and T7 payouts gate stubs with real tests in their owning backend milestones.

## Rationale

Reasoning and options: see `rationale.md`.
