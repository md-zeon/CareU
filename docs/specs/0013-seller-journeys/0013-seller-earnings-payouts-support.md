# 0013e. Seller earnings, payouts, and support journey

## Summary

This child covers scope feature 17. It gives sellers a believable money and help area with commission summaries, balances, payout history, cash on delivery status, and support entry points. CareU first party views stay separate from seller commission and payout views, and every pending money policy is shown as unconfirmed. Nothing here moves money or creates a real financial record.

## Requirements

**User stories**:

1. As a reviewer, I want seller earnings and payout screens so that I can judge how a seller understands money without real processing.
2. As a reviewer checking policy, I want CareU first party separation so that no first party sale appears to create seller commission or payout liability.
3. As a seller user, I want support and dispute entry points so that I can see where help and money views stay separate.

**Acceptance criteria** (the contract, each criterion is independently checkable):

1. **AC-1**: A seller money hub renders for seller personas with role appropriate links, while CareU shop staff see a first party view with no seller commission, seller balance, or seller payout view, and a guest sees the existing sign in required prototype gate.
2. **AC-2**: Commission summaries show order context, funding basis, and amount on mock data, with rate labels clearly marked as unconfirmed and no new category rate invented.
3. **AC-3**: Balance and settlement screens show eligibility after delivery, return window, and no blocking dispute, with the window length visibly unconfirmed and a dispute blocking only the affected seller view.
4. **AC-4**: Payout history shows period, status, amount, and recorded method or destination reference with failed transfer reconciliation views, and no transfer is created or simulated as settled money movement.
5. **AC-5**: Cash on delivery status appears under CareU ownership, seller views never collect, remit, or reconcile cash, and a shortage is shown only as an open review item with no seller debt or confirmed expense.
6. **AC-6**: Support and dispute entry lists cases, status history, and reply drafts, keeps support and financial views separate, and provides default, empty, loading, error, and success states with translated `en` and `bn` strings, integer BDT money, noindex routes, and switcher shortcuts.

## Decision

**Chosen option**: Extend the accepted `MockCommissionSummary`, `MockSettlement`, `MockPayout`, `MockCodView`, and support case contracts with seller side getter helpers, and use versioned stores for review only drafts.

This reuses the money and support mock records from spec 0004 without treating any prototype action as a financial effect.

**Implementation skills**: `zustand-persist-state` (project skill, `.agents/skills/zustand-persist-state/`) · `nextjs-zustand` (project skill, `.agents/skills/nextjs-zustand/`)

## Feature design

**Data model sketch**:

| Entity | Source | Fields added or used | Rules |
|---|---|---|---|
| `MockCommissionSummary` | `lib/mock/seller/types.ts` | `shopId`, `orderId`, `basis`, `rateLabel`, `amountBdt` | Rate label must be marked unconfirmed, amount is a fixture snapshot |
| `MockSettlement` | `lib/mock/seller/types.ts` | `shopId`, `periodLabel`, `status`, `amountBdt`, `orderRefs` | Eligibility is a view only and never releases money |
| `MockPayout` | `lib/mock/seller/types.ts` | `shopId`, `periodLabel`, `status`, `amountBdt`, `methodLabel`, `reference` | Method is bank transfer or mobile wallet, cadence and threshold are unconfirmed |
| `MockCodView` | `lib/mock/orders/types.ts` | `collectionStatus`, `amountBdt`, `notes` | CareU owns collection and reconciliation, no seller cash action |
| `MockSupportCaseView` and `MockSupportCaseDetail` | `lib/mock/support/types.ts` | case reference, category, priority, status, order context, events | Seller view is scoped by shop and persona in mock getters |
| Seller money store | new in `lib/store/seller/` | persona id, shop id, selected period, note draft, dispute context | Versioned, reset on persona change, no money effect |
| Seller support draft store | new in `lib/store/seller/` | persona id, shop id, case type, description, attachment placeholder labels, reply draft | Versioned, reset on persona change, no real case write |

**State transitions**:

| State | Trigger | Result |
|---|---|---|
| draft summary | money hub opened | fixture summaries shown with unconfirmed markers |
| eligible view | scenario selected | eligibility wording based on delivery, unconfirmed window, and dispute status |
| payout history | scenario selected | paid, processing, pending, or failed views shown from fixtures |
| failed transfer review | scenario selected | reconciliation note view with no new transfer |
| open support case | seller starts a case | draft stored in browser only with placeholder attachment labels |
| dispute linked | scenario selected | dispute view blocks only the affected seller view and records both explanations as mock text |

**API surface**:

| Surface | Kind | Key inputs | Key outputs | Access | Key errors or states |
|---|---|---|---|---|---|
| `getMockSellerMoneySummary(shopId, options)` | sync getter | shop id, optional `scenario` | commission, balance, and settlement views | prototype UI only | empty, loading, error, unknown scenario fallback |
| `getMockPayoutsForShop(shopId, options)` | sync getter | shop id, optional `scenario` | payout history | prototype UI only | no payout view for first party shop |
| `getMockCommissionSummaries(shopId, options)` | sync getter | shop id, optional `scenario` | commission summary rows | prototype UI only | unconfirmed rate labels on every row |
| `getMockCodViewsForShop(shopId, options)` | sync getter | shop id, optional `scenario` | cash on delivery status rows | prototype UI only | open discrepancy view with no seller debt label |
| `getMockSellerCases(shopId, options)` | sync getter | shop id, optional `scenario` | support and dispute case list | prototype UI only | empty, loading, error, not found |
| `useSellerMoneyStore` and `useSellerSupportDraftStore` | versioned browser stores | persona id, shop id, draft patch, action | local note and case drafts | browser only | invalid stored data resets, persona change clears scope |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Show commission | Order context, funding basis, amount, rate label | `MockCommissionSummary` fixtures, with explicit unconfirmed rate copy |
| Show balance | Settlement amount, period, eligibility label | `MockSettlement` fixtures plus static eligibility copy with unconfirmed window marker |
| Show discount treatment | CareU funded or seller funded basis | `MockCommissionSummary.basis` fixture text, never a recomputed commission |
| Show payouts | Period, status, amount, method, reference | `MockPayout` fixture fields formatted as integer BDT |
| Show cash on delivery | Collection status, amount, notes | `MockCodView` fixtures with static CareU ownership copy |
| Show support | Case reference, category, priority, status, history | `MockSupportCaseView` and `MockSupportCaseDetail` fixtures filtered by shop |
| Show dispute impact | Blocked eligibility note and both explanations | Fixture dispute text with seller scoped impact wording |
| Persist drafts | Selected period, note, case and reply drafts | Versioned stores with manual rehydration and persona reset |

**Key invariants**:

1. No real payout, transfer, refund, settlement, reconciliation, or case submission occurs.
2. CareU first party sales never produce seller commission, seller balance, or seller payout liability in the prototype.
3. Commission rates, return windows, payout cadence, payout thresholds, and refund limits stay visibly unconfirmed.
4. Discount funding basis follows the confirmed treatment and is shown as fixture text, not as a new policy calculation.
5. Cash on delivery remains CareU owned, and a shortage is never auto classified as seller debt or a confirmed CareU expense.
6. Support operations stay separate from financial operations, and unresolved disputes block only the affected seller view.
7. All money is integer BDT, all labels are translated in `en` and `bn`, and seller routes are noindex.

**Security model**:

Prototype only. Persona and role views are policy rehearsal and not server enforcement. No real personal data, account number, wallet detail, transaction secret, or signed document is placed in browser storage. Real finance and support authorization belong to backend wiring feature 27.

**Configuration required**:

None.

**Critical test scenarios**:

1. Happy path: a seller owner reviews commission, balance, payout history, cash on delivery status, and case list with stable references, verifies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**.
2. Failure case: empty payout history, failed transfer review, unknown scenario, and corrupted store data all render intended fallback states, verifies **AC-4**, **AC-6**.
3. Boundary: CareU staff see no seller money view, a rate label is unconfirmed, a cash shortage is only an open review item, and a linked dispute blocks only the affected seller view, verifies **AC-1**, **AC-2**, **AC-3**, **AC-5**.

## Build plan

Build approach: **Facade**. Lead with the money hub, then add payout, cash on delivery, and support views.

1. Add money, payout, commission, cash on delivery, and seller case getters plus the versioned money and support draft stores, satisfies **AC-1**, **AC-2**, **AC-6**.
2. Build the seller money hub with commission, balance, settlement, and unconfirmed policy labels, satisfies **AC-2**, **AC-3**.
3. Build payout history and cash on delivery status screens with CareU ownership wording, satisfies **AC-4**, **AC-5**.
4. Build support and dispute entry screens, then run the scenario, bilingual, noindex, and switcher shortcut pass, satisfies **AC-3**, **AC-6**.

## Consequences

**Positive**: sellers can review the whole money and help story without any real financial risk.
**Negative / tradeoffs**: unconfirmed labels may be replaced after policy approval, and browser drafts will be discarded when real finance workflows are wired.
**Neutral**: no schema change, migration, or new dependency.

## Follow-up

1. [ ] Confirm commission rates, payout cadence, payout threshold, refund limits, and return window before backend wiring.
2. [ ] Register every earnings, payout, cash on delivery, and support scenario in `prototypeJourneyShortcuts`.

Inline rationale: this journey reuses the accepted money and support mock records so the prototype can show the boundary between seller earnings and CareU first party treatment without inventing policy values.
