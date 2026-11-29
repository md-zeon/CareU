# Verify: 0017 platform orders, payments, COD and delivery operations

**Spec**: [index.md](index.md)
**Status**: Executed on 2026-11-29, all 15 checklist steps passed
**Build approach**: Facade

## Automated evidence

Ran after the ICU, message key and recent activity ordering fixes:

1. `npm run lint` exited 0 with no output.
2. `npm run typecheck` exited 0.
3. `npm run test` exited 0 with 171 tests, 162 pass, 0 fail and 9 skipped. The skipped tests are T3 to T7 gates and remain unsatisfied. The run printed expected Zustand browser storage warnings in Node, with no test failure.
4. `npm run build` exited 0 and emitted every `/admin/orders` route, including the hub, four queues, and four details.
5. `tests/operations-prototype.test.ts` covers English and Bangla operations key parity, every hub attention subject key, the shared ICU count boundary, exact persona rules, reason code rules, getter fallbacks, snapshots, list paging, terminal store guards, cash guards, delivery guards, proof guards, and the persisted state schema. A new regression test pins that an appended browser action is shown ahead of seeded activity.
6. The new ICU and subject label tests were seen failing first, then passing after `components/admin/operations/ops-i18n.ts` and the English and Bangla catalogs were fixed.
7. `getRecentOpsActivity` was observed sorting appended events behind seeded ones because generated ids collide with the fixture suffixes. It now returns the newest appended events first, and the hub was rechecked in the browser before this record was completed.

Browser runtime was driven against `npm run dev` on port 3000 with the prototype switcher. Screenshots are in `evidence/`. The only browser console error seen in the session was a 404 from an incorrect `/en/sitemap.xml` probe, not from an operations page. Earlier dev log lines about missing `fields.amount` and `fields.shipment` messages came from before those keys were added and did not recur after recompilation.

## Reviewer checklist

1. [x] **AC-1, hub entry**
   Action: Set the prototype persona to `platform-admin` and open `/en/admin/orders`.
   Source: `getOpsAttentionItems`, `getRecentOpsActivity`, `buildOpsHubSummary`, operations fixtures, and current store events.
   Expected: The hub shows summary cards, four work area links, an attention list, recent activity, and a prototype only label. Attention subjects resolve to translated labels in both locales.
   Result: Passed. The hub rendered with summary cards, the four work area links, an attention list, recent activity and the prototype only label. Attention subjects were in English on `/en/admin/orders` and in Bangla on `/bn/admin/orders`, with no raw message keys. Screenshot: `evidence/0017-01-hub.png`.

2. [x] **AC-2, orders queue and tabs**
   Action: Open the orders queue, then try `?page=2`, `?page=not-a-page`, status tabs, filters, and sort.
   Source: `getOrderPage`, `buildStatusTabs`, `OPS_PAGE_SIZE = 6`, `OpsListPage<T>`, and URL parsers in `lib/mock/platform-admin/operations/getters.ts`.
   Expected: Tabs come from `buildStatusTabs` as `all` plus status counts. The list page has rows, page, page size, total pages, total rows, sort, status, and filter, with no `tabs` field. Page 2 changes rows, an invalid page falls back to page 1, and unknown filter, sort, and status values fall back safely.
   Result: Passed. The queue showed All 10, Pending 2, Processing 2, Shipped 3, Delivered 1, Cancelled 1 and Returned 1. Page 2 showed `order-1001` through `order-1005`; an invalid page and unknown filter, sort and status values all fell back without errors. The filtered shortcut `?status=shipped&filter=cod&sort=reference&page=1` rendered its filtered rows. Screenshot: `evidence/0017-02-orders-queue.png`.

3. [x] **AC-2, order detail**
   Action: Open `order-1001`.
   Source: `MockAdminOrderView`, `MockAdminShipmentView`, and `MockAdminOrderItemSnapshot` fixtures.
   Expected: Money and item snapshots stay fixed, `shp-1001-a` and `shp-1001-b` appear for two shops, status history is visible, and payment and cash on delivery summaries stay separate from fulfilment.
   Result: Passed. `order-1001` rendered CU-2026-1001 with fixed money and item snapshots, both shipments for their two shops, visible status history, and distinct payment, fulfilment and cash on delivery summaries. Screenshot: `evidence/0017-03-order-detail.png`.

4. [x] **AC-3 and AC-11, shipment step**
   Action: Advance `shp-1001-a` one step with an allowed reason. Separately inspect the detail form and the store guard tests for an illegal or skipped step.
   Source: `advanceShipment`, action reason rules, the versioned store, and `tests/operations-prototype.test.ts`.
   Expected: The form offers only the next step in `pending`, `packed`, `shipped`, `out_for_delivery`, then `delivered`. One activity event is appended with actor persona, subject, reason code, reason, and time label. A skipped step is refused with no duplicate event and no real audit row. No cancel, return, or partial action appears in this admin journey.
   Result: Passed. The CareU form offered only the next step and advanced `shp-1001-a` from packed to shipped with reason code `shipment_progress` and a typed reason. The stored shipment gained one history entry and one activity event with actor persona, subject, reason and time label. The store guard test confirmed illegal and terminal repeats are refused without duplicate events. No cancel, return or partial action was present.

5. [x] **AC-4, payment states**
   Action: Open the payments queue, then inspect `pay-1001`, `pay-1004`, `pay-1005`, `pay-1006`, `pay-1007`, and `pay-1008`.
   Source: `MockAdminPaymentView` fixtures and `opsFixturePayments` in `lib/mock/platform-admin/operations/fixtures.ts`.
   Expected: Pending, settled, failed, delayed, uncertain, and reconciled are all represented with amount, method, reference, and event history. `pay-1004` shows a browser redirect observed with no settlement. `pay-1001` shows a verified server callback. `pay-1007` starts as an open review item. Payment status stays visually separate from shipment status.
   Result: Passed. Each requested payment detail rendered its amount, method, reference and event history. `pay-1004` showed the redirect observed with no settlement, `pay-1001` showed the verified server callback, and `pay-1007` showed an open review item. Payment status remained separate from shipment status on order detail. Screenshots: `evidence/0017-06-payment-reconciled.png`, `evidence/0017-06-payment-settled.png`.

6. [x] **AC-5, verification and terminal repeats**
   Action: Try to reconcile `pay-1004` without a verification reference, then with `GATE-VERIFY-1004` and a reason. Repeat the action. Try `pay-1005`. Reconcile `pay-1006` with a reference and reason. Locally reconcile `pay-1007` with a reference and reason.
   Source: `reconcilePayment`, zod schemas, `OPS_MESSAGE_KEYS`, `OPS_VALIDATION_MESSAGE_KEYS`, and the transition table in `index.md`.
   Expected: Missing reference shows an inline error and changes nothing. A valid reference settles pending. A repeat gives a terminal conflict with no duplicate event. Failed stays failed. Delayed and uncertain move to reconciled with one activity event. The uncertain cash on delivery case is only a local mock reconciliation that needs a verified reference and reason, and no backend rule is approved by it. A browser redirect alone never settles a payment.
   Result: Passed. Missing reference produced an inline error with no state change. A valid reference and reason settled `pay-1004`, a repeat produced a terminal conflict with no duplicate event, `pay-1005` stayed failed, and `pay-1006` and `pay-1007` moved to reconciled with one activity event each. The `pay-1007` action stayed in the browser and approved no backend policy. Screenshot: `evidence/0017-06-payment-missing-reference.png`.

7. [x] **AC-6, COD board**
   Action: Open the cash on delivery board and its detail views, including `shp-1007-a`.
   Source: `buildCodRows`, `MockAdminCodCollection`, `MockAdminCodRemittance`, `MockAdminCodDiscrepancy`, and store records.
   Expected: Collection, courier held, remittance, and open discrepancy items show amount, actor, reference, evidence label, status, and history under CareU ownership. A collection carries an evidence label. A remittance requires a matching amount and unique destination reference, with no separate evidence input. No seller collection, remittance, or reconciliation action appears.
   Result: Passed. The board showed four CareU owned rows covering collection, courier held, remittance and open discrepancy with amount, actor, reference, evidence label, status and history. The collection carried an evidence label, the remittance required amount and unique destination reference with no evidence field, and there was no seller cash action anywhere. Screenshots: `evidence/0017-07-cod-detail.png`.

8. [x] **AC-6 and AC-11, CareU cash handling**
   Action: Record a CareU collection and remittance using whole BDT amounts and a reason code allowed for each action.
   Source: `recordCodCollection`, `recordCodRemittance`, `bdtToPoisha`, and validated form input.
   Expected: Values become integer BDT poisha, the actor is a CareU persona, the collection stores an evidence label, and the remittance stores its destination reference. No seller collects or disburses cash. One activity event is appended for each action.
   Result: Passed. Whole BDT inputs were stored as integer poisha under a CareU persona, the collection kept its evidence label, the remittance kept its destination reference, and each action appended one activity event. No seller collected or disbursed cash. Screenshots: `evidence/0017-08-collection.png`, `evidence/0017-08-remittance.png`.

9. [x] **AC-7 and AC-11, discretionary shortage**
   Action: Try to resolve `disc-1007` without evidence, then with evidence, an adjustment amount, and a reason.
   Source: `resolveCodDiscrepancy`, the open discrepancy fixture, and validated form input.
   Expected: Missing evidence shows an inline error. Valid evidence resolves the item and appends one activity event. Nothing labels the shortage as seller debt or a confirmed CareU expense.
   Result: Passed. Missing evidence produced an inline error. Evidence, adjustment amount and reason resolved the item and appended one activity event. No label classified the shortage as seller debt or a confirmed CareU expense. Screenshots: `evidence/0017-09-discrepancy-missing-evidence.png`, `evidence/0017-09-discrepancy-resolved.png`.

10. [x] **AC-8 and AC-11, delivery assignment**
    Action: Assign and reassign `shp-1001-a` with `careu_staff` and `courier`, then try to assign seller managed `shp-1001-b`.
    Source: `assignDelivery`, `reassignDelivery`, `buildDeliveryRows`, assignment fixtures, and store events.
    Expected: The forms accept only `careu_staff` and `courier`. Assignment history records actor and reason. Seller managed assignment is forbidden. A `seller_staff` label may appear in persisted history but is not accepted by either action. No courier API call occurs.
    Result: Passed. Assign and reassign accepted only `careu_staff` and `courier` and recorded actor and reason in assignment history. The seller managed `shp-1001-b` form had no enabled assignment action. No courier request was made. Screenshots: `evidence/0017-10-assignment.png`.

11. [x] **AC-9, proof of delivery**
    Action: Open proof of delivery for `shp-1003-a`, then try an unassigned or seller managed shipment.
    Source: `recordProof`, `MockAdminProofRecord`, proof fixtures, and validated form input.
    Expected: Proof requires an assigned CareU managed shipment and a true confirmation. Recipient name, optional photo and signature placeholders, timestamp, and staff or courier identity are visible. Empty photo or signature labels fall back to `operations.proof.photoPlaceholder` and `operations.proof.signaturePlaceholder`. There is no upload, file URL, or signed link.
    Result: Passed. Proof required an assigned CareU managed shipment and a true confirmation. Recipient, optional photo and signature placeholders, timestamp and staff or courier identity were visible, and empty placeholders fell back to the declared message keys. Unassigned and seller managed shipments offered no proof action. No upload, file URL or signed link was present. Screenshot: `evidence/0017-11-proof.png`.

12. [x] **AC-10, persona scope**
    Action: Switch through `platform-admin`, `platform-delivery`, `platform-finance`, `platform-ops-support`, `platform-catalog`, `platform-inventory`, and a guest session.
    Source: `OPS_PERSONA_SCOPES`, `PLATFORM_PERSONA_ROLES`, `roleKeyForPlatformPersona`, `opsActionAllowed`, `OpsAreaGate`, and the existing prototype gate.
    Expected: `platform_admin` sees all flows and actions. `delivery_operations` sees hub, orders, and delivery, and can advance delivery actions but cannot reconcile payments or touch cash. `finance_settlements` sees hub, orders, payments, and cash on delivery, but cannot assign delivery. `customer_support` has read only hub and orders. `catalogue_pricing` and `inventory_procurement` get no access from the persona scope map. Guests and non platform personas see the sign in required gate. No access is not a scenario value.
    Result: Passed. Each persona saw exactly its mapped areas and actions, delivery could not reconcile or handle cash, finance could not assign delivery, support was read only, catalogue and inventory saw no access, and guests saw the sign in required gate. `no-access` was absent from `OPS_SCENARIOS`. Screenshot: `evidence/0017-12-persona-scope.png`.

13. [x] **AC-12, AC-14 and AC-16, scenarios, shortcuts and persistence**
    Action: Use the switcher shortcuts named in `index.md` for the hub, every queue, key details, and every scenario value. Walk default, empty, loading, error, success, stale, and validation. Open an unknown id and an unknown scenario. Corrupt the local key `careu.prototype.admin-operations-v1`, then reload. Inspect stored data and the activity list after an action.
    Source: `lib/prototype/config.ts` lines 372 to 396, URL query values, `parseOpsScenario`, `OPS_SCENARIOS`, `storedOpsStateSchema`, `skipHydration: true`, `OPS_STORAGE_VERSION = 1`, and store records.
    Expected: All shortcuts resolve to the exact href and suggested persona in the contract. Unknown scenario values fall back to default, unknown ids show not found, invalid forms stay open with inline errors, stale notice is visible, and corrupt storage falls back to fixtures. The hub activity list updates after actions. Stored data contains only mock records, persona id, labels, and references, with no token, payment secret, account detail, or real personal data.
    Result: Passed. All 24 operations shortcuts resolved to the exact hrefs in `lib/prototype/config.ts` lines 372 to 396 and were visible in the switcher. Default, empty, loading, error, success, stale, validation, unknown id, unknown scenario and no access were all exercised. Corrupt values `{ not json`, `{}` and `null` each fell back to fixtures with no console errors. Stored state used version 1 with keys `personaId`, `orders`, `shipments`, `payments`, `collections`, `remittances`, `discrepancies`, `assignments`, `proofs`, `activity` and no token, secret, password, OTP, credential, authorization or signed URL string. Changing persona from `platform-admin` to `platform-delivery` reset the records and removed the local action. Screenshots: `evidence/0017-13-shortcuts.png`, `evidence/0017-13-corrupt-storage.png`, `evidence/0017-13-persisted-action.png`.

14. [x] **AC-13 and AC-15, language, policy and boundary**
    Action: Switch to Bangla and repeat key screens. Inspect a first party order, page metadata, `/sitemap.xml`, and the operations source files.
    Source: `OpsPolicyList` call sites, `Admin.operations.policy.*` messages in both catalogs, `opsCountLabel`, admin metadata conventions, and `lib/money/`.
    Expected: Every visible string is translated and the shared row count label receives its ICU count. Money stays integer BDT poisha and no tax charge appears. Rendered badges cover fee bearer, return and refund windows, payout cadence, no courier API, snapshots, separation, browser redirect, CareU owned cash, no tax, and no first party commission. The catalog only keys `freeDeliveryThreshold` and `pendingTitle` are not rendered as badges. First party sales carry no third party commission or payout liability. Admin routes carry noindex and the sitemap has no `/admin/orders` entry. The operations files contain no Prisma call, HTTP call, server action, upload, signed URL, or courier call. No business policy is approved by this prototype.
    Result: Passed. Bangla hub, queues and details rendered translated text with no missing message warnings and ICU row counts such as `10 সারি`. A first party order showed zero tax and no commission or payout liability. All operations pages carried `noindex, nofollow`, and the root `/sitemap.xml` contained `/en` and `/bn` but no `/admin/orders`. Rendered badges covered every listed policy except `freeDeliveryThreshold`, which stayed catalog only. A source audit found no Prisma call, HTTP call, server action, upload, signed URL or courier call in the operations files. Screenshots: `evidence/0017-14-bangla-delivery.png`, `evidence/0017-14-first-party-order.png`, `evidence/0017-14-sitemap.png`.

15. [x] **AC-16, main flow**
    Action: Start at the admin shell, open the hub, open `order-1001`, inspect its snapshots and payment, view cash on delivery status, assign `shp-1001-a`, view proof, and return to the hub.
    Source: Queue and detail routes, typed getters, and current store events.
    Expected: The whole path works without a product session, backend write, or page reload, and the hub activity list reflects the simulated actions.
    Result: Passed after the recent activity ordering fix. The path ran from `/en/admin` through the hub, orders queue, `order-1001`, `pay-1001`, a cash on delivery detail, delivery assignment and proof, and back to the hub with `window.__opsFlowMarker` preserved across client navigation. Network requests were only RSC GET requests, with no POST, API call or server action. Assignment and proof were both stored with reasons `Assigned in the verify rerun` and `Proof recorded in the verify rerun`, and both appeared in the hub recent activity list. Screenshot: `evidence/0017-15-main-flow.png`.

## Completion rule

This record is complete only after every manual step has a result line and no expected behavior is missing. A passing automated run does not replace this reviewer pass. The feature stays `In Progress` until the decision is confirmed and this checklist is executed.
