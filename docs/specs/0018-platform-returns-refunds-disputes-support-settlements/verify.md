# Verify: Platform returns, refunds, disputes, support, and settlements journey · spec 0018 · updated 2026-11-29

_Steps derived from spec 0018 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] Enter the admin shell as platform admin, finance, and support, open `/en/admin/returns-support`, and expect the hub cards, six quick links, attention list, recent activity, and prototype only label, with finance money emphasis and support case emphasis. → AC-1
- [ ] Open each of the six queues and one stable id detail, set `page=99` and `scenario=unknown`, and expect page 1, default state, working tabs and filters, and a typed not found view for an unknown id. → AC-2
- [ ] Sign in as the customer, open `/en/account/orders/CU-1003?returnItem=oi-5`, submit a reason and description, and expect a success link with a stable return id. Repeat with `CU-2000?returnItem=oi-7` and `oi-missing` and expect not found with no prefill. → AC-3
- [ ] Follow that stable return id into the customer panel and admin detail, use both cross links, and expect matching routes, correct persona suggestions, and no change to another persona review state. → AC-4
- [ ] Approve or reject a return in `REQUESTED` or `UNDER_REVIEW` with a reason code and written reason, then repeat and expect conflict, unchanged status, and no duplicate event. → AC-5
- [ ] Open a refund detail and expect the captured integer BDT poisha snapshot and confirmed method wording. Move to `PROCESSING` and `COMPLETED` without a transaction reference and expect inline validation, then supply one and expect the allowed status. → AC-6
- [ ] Open a dispute and expect both explanations, evidence labels, order and item history, decision reason, resolution, money impact, and eligibility impact. Resolve it and confirm only its own shop and items are unblocked or blocked. → AC-7
- [ ] Open a support case and expect category, priority, status events, customer visible and internal messages, and resolution. Resolve without a reason and expect validation, then resolve with a reason and confirm refund, balance, and payout state are unchanged. → AC-8
- [ ] Open seller balances as platform admin and expect shop, first party flag, available, pending, blocked, and derived eligibility. Confirm `shop-caru` has no seller balance or seller payout view and no manual eligibility toggle exists. → AC-9
- [ ] Open each payout batch state and expect batch enum coverage and item enum coverage. Approve with reason, method, and destination reference and expect the batch to move only to `APPROVED`. → AC-10
- [ ] Record paid and failed item outcomes, expect a reference for paid and a failure reason for failed. With mixed outcomes expect `PARTIAL`, retry a failed item with a new reference, and expect one new event and no real money movement. → AC-11
- [ ] Trigger invalid, forbidden, not found, conflict, and stale actions and expect a typed envelope with the matching code, message key, field errors where relevant, no local write, and preserved entered values. → AC-12
- [ ] After each sensitive action inspect the activity list and expect one event with actor persona, action code, entity type and id, reason code, written reason, and fixed time label. Confirm no network call, Prisma call, server action, audit row, message, courier call, stock, payment, cash, or payout effect. → AC-13
- [ ] Rehearse platform admin, finance, support, delivery, catalogue, inventory, guest, and non platform personas and expect the recorded visibility and action rules, with sign in required for guests and no access for restricted platform personas. → AC-14
- [ ] Corrupt both versioned stores and switch personas, then expect seeded fixture fallback, manual rehydration, zod validation, normalized merge, typed selectors, and reset of local overlays. → AC-15
- [ ] Open every work area and expect the nine pending markers with no invented number, date, fee, threshold, or rate, no tax charge, CareU ownership of cash on delivery, sellers never collecting or remitting cash, and shortages staying open review items. → AC-16
- [ ] Apply all nine scenario values and an unknown value on every surface and expect default fallback for unknown. Confirm English and Bangla strings mirror, integer BDT money, noindex admin routes, sitemap exclusion, and no real personal data in browser storage. → AC-17
- [ ] Walk the main thread from admin shell to hub, return decision, refund decision, dispute impact, seller balance, batch approval, item outcome, and back to hub with the activity list updated. Repeat with the switcher personas and confirm no persona state leaks. → AC-18
- [ ] Value source V1: switch persona with the switcher and confirm each action actor comes from `usePrototypeSession` through the config map, not a client field. → AC-13, AC-14
- [ ] Value source V2: on every queue confirm tabs and filters match the typed status constants, including all return and refund statuses. → AC-2, AC-5, AC-6
- [ ] Value source V3: set `page=99`, `scenario=unknown`, and an invalid scenario and confirm URL parsing falls back to page 1 and default. → AC-2, AC-17
- [ ] Value source V4: open return and refund details and confirm order, shipment, item, and shop context come from stable fixture ids plus validated customer draft input. → AC-3, AC-4
- [ ] Value source V5: submit customer returns for owned, foreign, and unknown items and confirm only owned items resolve from the active customer persona's mock orders. → AC-3
- [ ] Value source V6: submit a valid customer return and confirm the shared id and `REQUESTED` status come from the seeded key plus draft overlay. → AC-3, AC-4
- [ ] Value source V7: use cross links and confirm the route pair comes from the stable id and matching orderNumber in the same fixture. → AC-4
- [ ] Value source V8: compare refund detail against the immutable fixture and confirm amount and currency are never recalculated. → AC-6
- [ ] Value source V9: inspect refund method labels and confirm only the confirmed wording constant appears. → AC-6, AC-16
- [ ] Value source V10: submit refund actions with and without a transaction reference and confirm zod requires it only for `PROCESSING` and `COMPLETED`. → AC-6, AC-12
- [ ] Value source V11: resolve a dispute and confirm customer and seller explanations and evidence labels remain visible and unchanged. → AC-7
- [ ] Value source V12: resolve and reopen scenarios around a dispute and confirm impact values come from the action input plus the derived shop block. → AC-7, AC-9
- [ ] Value source V13: add customer visible and internal support messages and confirm visibility comes from the fixture or validated input and stays distinct. → AC-8
- [ ] Value source V14: inspect balance amounts and derived eligibility and confirm amounts come from the seeded balance fixture plus derived status, not a manual control. → AC-9
- [ ] Value source V15: inspect the first party flag and shop scope and confirm exclusion comes from the shop fixture and spec 0001 mapping. → AC-9, AC-16
- [ ] Value source V16: approve a batch with and without reason, method, and destination and confirm zod wires only valid values into the stored action. → AC-10, AC-12
- [ ] Value source V17: move payout items through paid, failed, mixed, and retry states and confirm batch status is derived from all item statuses after approval. → AC-10, AC-11
- [ ] Value source V18: submit sensitive actions with missing or bad reason codes and written reasons and confirm zod blocks them with field errors. → AC-12, AC-13
- [ ] Value source V19: compare activity labels after two actions and confirm they are fixed fixture or helper labels, never the browser clock. → AC-13
- [ ] Value source V20: compare pending markers across queues and details and confirm text comes from the pending decisions in root `AGENTS.md` with no added value. → AC-16
- [ ] Value source V21: trigger every typed error and confirm message keys and field errors come from the envelope and resolve in both catalogs. → AC-12, AC-17

## Commands

- [ ] `npm run typecheck` → clean exit → AC-1 through AC-18
- [ ] `npm run lint` → clean exit → AC-1 through AC-18
- [ ] `npm run test` → 201 tests, 192 pass, 0 fail, 9 backend gates skipped → AC-2 through AC-18
- [ ] `npm run build` → passed, 335 static pages, 13 `returns-support` routes, sitemap has no such entries, robots disallows admin paths → AC-2, AC-17

## Acceptance-criteria coverage

- AC-1 covered by manual step 1 · AC-2 by step 2 · AC-3 by step 3 · AC-4 by step 4 · AC-5 by step 5 · AC-6 by step 6 · AC-7 by step 7 · AC-8 by step 8 · AC-9 by step 9 · AC-10 by step 10 · AC-11 by step 11 · AC-12 by step 12 · AC-13 by step 13 · AC-14 by step 14 · AC-15 by step 15 · AC-16 by step 16 · AC-17 by step 17 · AC-18 by step 18.
- Value sourcing rows V1 through V21 are each covered by one labelled manual step. Backend gates T6 refunds and T7 payouts remain skipped and are not satisfied by these prototype checks.
