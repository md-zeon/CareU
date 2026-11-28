# Verify: Seller earnings, payouts, and support journey · spec 0013e · updated 2026-11-28
_Steps derived from spec 0013e acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] As a guest, open `/en/seller/earnings` → the sign in required prototype gate appears and no seller money content is shown. → AC-1
- [ ] As Seller owner, open `/en/seller/earnings` → earnings, payouts, COD status and support case links are visible with the Urban Thread shop scope. → AC-1
- [ ] As CareU shop staff, open the seller area → the first party view appears with no seller commission, seller balance or seller payout view. → AC-1
- [ ] On the seller earnings screen, inspect each commission row → order context, funding basis, integer BDT amount and a clearly unconfirmed rate label are shown, with no invented numeric rate. → AC-2
- [ ] Switch between the two review periods and reload → the selected period persists in this browser only and no financial record changes. → AC-2, AC-3
- [ ] Open the dispute scenario → eligibility wording names delivery and the unconfirmed return window, and the dispute blocks only the affected seller view. → AC-3
- [ ] Open `/en/seller/payouts` in default and failed transfer states → period, status, amount, method and destination reference appear, and the failed transfer shows a reconciliation note with no simulated money movement. → AC-4
- [ ] Open `/en/seller/cod` in default and discrepancy states → CareU ownership copy, collection status, amount and notes are shown; a shortage appears only as an open review item with no seller debt or confirmed CareU expense. → AC-5
- [ ] Open the seller case list and detail screens in default, empty, loading, error and success states → case reference, category, priority, status, history and reply drafts are shown, and support stays separate from finance. → AC-6
- [ ] Repeat key screens in `/bn` and inspect page metadata → Bengali strings render, English strings remain complete, seller routes carry noindex, and prototype switcher shortcuts reach every scenario. → AC-6
- [ ] Switch persona after saving a period, review note or reply draft → drafts persist for the same persona and reset when the persona changes. → AC-6

## Commands

- [ ] `npm run typecheck` → exits 0. → AC-2, AC-3, AC-4, AC-5, AC-6
- [ ] `npm run lint` → exits 0. → AC-6
- [ ] `npm run test` → passes, with T3 to T7 still skipped as expected. → AC-6
- [ ] `npm run build` → exits 0 and all seller routes are present. → AC-6

## Acceptance-criteria coverage

- AC-1: covered by guest gate, seller owner role links and CareU first party separation checks.
- AC-2: covered by commission order context, funding basis, amount and unconfirmed rate checks.
- AC-3: covered by eligibility, unconfirmed return window, period selection and seller scoped dispute impact checks.
- AC-4: covered by payout history fields, failed transfer reconciliation and no simulated transfer checks.
- AC-5: covered by CareU COD ownership and open shortage review checks.
- AC-6: covered by scenario states, support case history, translated strings, noindex metadata, switcher shortcuts and command checks.
- Value sourcing: commission rows, balance snapshots, funding basis text, payout fields, COD notes, case history, dispute text and browser drafts are each exercised by the manual steps above.
