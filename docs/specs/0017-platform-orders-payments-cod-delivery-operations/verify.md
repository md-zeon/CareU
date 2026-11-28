# Verify: 0017 platform orders, payments, COD and delivery operations

**Spec**: [index.md](index.md)
**Status**: Draft for reviewer run, not yet executed
**Build approach**: Facade

## Automated evidence

Ran on 2026-11-28:

1. `npm run lint` exited 0 with no warnings.
2. `npm run typecheck` exited 0.
3. `npm run test` exited 0 with 163 tests, 154 pass, 0 fail and 9 skipped. The skipped tests are T3 to T7 gates and remain unsatisfied.
4. `npm run build` exited 0 and emitted every new `/admin/orders` route.
5. English and Bangla operations key parity passed inside `tests/operations-prototype.test.ts`.

The manual steps below have not been run yet. Record what you see in the result line after each step.

## Reviewer checklist

1. [ ] **AC-1, hub entry**
   Action: Set the prototype persona to platform admin and open `/en/admin/orders`.
   Source: Operations fixtures plus current store events.
   Expected: The hub shows summary cards, four work area links, an attention list, recent activity and a prototype only label.
   Result:

2. [ ] **AC-2, orders queue**
   Action: Open the orders queue, then try `?page=2` and `?page=not-a-page`. Use the filters and sort control.
   Source: `MockAdminOrderView` fixtures derived at read time, with URL query values parsed by the operations getters.
   Expected: Status tabs show counts, page 2 changes rows, the invalid page falls back to page 1, and unsupported values fall back safely.
   Result:

3. [ ] **AC-2, order detail**
   Action: Open `order-1001`.
   Source: Item and shipment fixtures.
   Expected: Money and item snapshots stay fixed, two shipments appear for two shops, status history is visible, and payment and COD summaries stay separate from fulfilment.
   Result:

4. [ ] **AC-3 and AC-11, shipment step**
   Action: Advance `shp-1001-a` one step with a reason, then try a skipped step.
   Source: Validated form input and the versioned store.
   Expected: One activity event is appended with actor persona, subject, reason and time label. The skipped step is refused with no duplicate event and no real audit row.
   Result:

5. [ ] **AC-3, pending policy views**
   Action: Inspect cancelled and returned capability views.
   Source: Explicit unconfirmed fixture labels and next-intl messages.
   Expected: Partial fulfilment, cancellation, return and refund guidance stays read only while policy is pending.
   Result:

6. [ ] **AC-4, payment detail**
   Action: Open `pay-1004`.
   Source: `MockAdminPaymentView` fixtures.
   Expected: Pending status is shown with browser redirect observed, event history, amount, method and reference. Payment status is visually separate from shipment status.
   Result:

7. [ ] **AC-5, verification and terminal repeats**
   Action: Try to reconcile `pay-1004` without a verification reference, then with reference `GATE-VERIFY-1004` and a reason. Repeat the action, then try `pay-1005`.
   Source: Zod schemas and validated form input.
   Expected: Missing reference shows an inline error and changes nothing. A valid reference settles the payment. The repeat gives a terminal conflict with no duplicate event. Failed `pay-1005` stays failed.
   Result:

8. [ ] **AC-5, delayed and uncertain payments**
   Action: Reconcile delayed `pay-1006` and uncertain `pay-1007` with a reference and reason.
   Source: Validated form input and the confirmed transition table.
   Expected: Both move to reconciled and each appends one activity event.
   Result:

9. [ ] **AC-6, COD board**
   Action: Open the COD board and its detail views.
   Source: COD collection, remittance and discrepancy fixtures plus store records.
   Expected: Collection, courier held, remittance and open discrepancy items show amount, actor, reference, evidence label and history. No seller collection, remittance or reconciliation action appears.
   Result:

10. [ ] **AC-6, CareU cash handling**
    Action: Record a CareU collection and remittance using whole BDT amounts.
    Source: Validated form input plus the integer BDT helper from `lib/money/`.
    Expected: Values become integer BDT poisha, the actor is a CareU persona, evidence is recorded, and no seller collects or disburses cash.
    Result:

11. [ ] **AC-7 and AC-11, discretionary shortage**
    Action: Try to resolve `disc-1007` without evidence, then with evidence and a reason.
    Source: Validated form input and the open discrepancy fixture.
    Expected: Missing evidence shows an inline error. Valid evidence resolves the item and appends one activity event. Nothing labels the shortage as seller debt or a confirmed CareU expense.
    Result:

12. [ ] **AC-8 and AC-11, delivery assignment**
    Action: Assign and reassign `shp-1001-a` with a reason, then try to assign seller managed `shp-1001-b`.
    Source: Validated assignment form, assignment fixtures and store events.
    Expected: Assignment history records actor and reason, seller managed assignment is forbidden, and no courier API call occurs.
    Result:

13. [ ] **AC-9, proof of delivery**
    Action: Open proof of delivery for a CareU managed shipment.
    Source: Proof fixture labels and validated form input.
    Expected: Confirmation, recipient name, optional photo or signature placeholders, timestamp and staff or courier identity are visible. There is no upload, file URL or signed link.
    Result:

14. [ ] **AC-10, persona scope**
    Action: Switch through platform admin, delivery operations, finance, customer support, catalogue, inventory and guest.
    Source: `OpsPersonaScope` and the existing prototype gate.
    Expected: Admin sees all flows. Delivery sees orders and delivery and can assign but cannot reconcile payments or touch cash. Finance sees payments and COD but cannot assign delivery. Support sees orders read only. Catalogue and inventory see no access. Guest sees the sign in required gate.
    Result:

15. [ ] **AC-12, AC-14 and AC-16, scenarios and shortcuts**
    Action: Use the switcher shortcuts for the hub, every queue, key details and every scenario value. Walk default, empty, loading, error, success, stale, validation, no access and not found. Try an unknown scenario and unknown id. Corrupt the local key `careu.prototype.admin-operations-v1` and reload. Inspect stored data.
    Source: URL query values, scenario helpers, corrupted state fallback and store records.
    Expected: Shortcuts resolve, unknown values fall back to default, unknown ids show not found, invalid forms stay open with inline errors, stale retry is visible, corrupt storage falls back to fixtures, and the hub activity list updates after actions. Stored data contains no token, payment secret, account detail or personal data.
    Result:

16. [ ] **AC-13 and AC-15, language, policy and boundary**
    Action: Switch to Bangla and repeat key screens. Check a first party order, then inspect page metadata, `/en/sitemap.xml` and the new operations source files.
    Source: next-intl catalogs, explicit unconfirmed fixture labels, admin metadata conventions and the integer BDT helper.
    Expected: Every visible string is translated, money stays integer BDT poisha, no tax charge appears, pending policies stay labeled unconfirmed, first party sales carry no third party commission or payout liability, admin routes carry noindex, and the sitemap has no `/admin/orders` entry. The new operations files contain no Prisma call, HTTP call, server action, upload, signed URL or courier call.
    Result:

## Completion rule

This record is complete only after every manual step has a result line and no expected behavior is missing. A passing automated run does not replace this reviewer pass.
