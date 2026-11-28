# 0013. Seller journeys

**Date**: 2026-11-27
**Status**: In Progress

## Summary

This umbrella covers the five seller prototype journeys recorded as scope features 13 through 17. They share one seller area shell, a small extension of the accepted mock data layer, and versioned browser stores so a reviewer can move from seller application to earnings without any real backend behavior. The design reuses the UI direction and prototype access model already accepted in specs 0004 and 0005. Each journey is a child spec that can be built on its own, in the scope order.

## Structure

1. [0013-seller-entry-onboarding/index.md](0013-seller-entry-onboarding/index.md): application, private document views, status screens, and one shop setup for scope feature 13.
2. [0013-seller-dashboard-shop-management.md](0013-seller-dashboard-shop-management.md): seller home, shop profile, staff views, and shop status screens for scope feature 14.
3. [0013-seller-catalog-listings-inventory.md](0013-seller-catalog-listings-inventory.md): listings, variants, pricing, media placeholders, and stock screens for scope feature 15.
4. [0013-seller-orders-fulfillment-delivery.md](0013-seller-orders-fulfillment-delivery.md): order lists, shipment detail, fulfillment steps, delivery, and proof of delivery views for scope feature 16.
5. [0013-seller-earnings-payouts-support/index.md](0013-seller-earnings-payouts-support/index.md): commission summaries, balances, payout history, cash on delivery status views, and support entry for scope feature 17.

## Cross child contract

**Build approach**: Facade, inherited from the scope header. Every surface is a believable screen on mock data. No Prisma query, no API call, no real auth check, and no real money movement is introduced by any child.

**Shared shell**: one seller area layout under `app/[locale]/(storefront)/seller/` with locale aware navigation, a visible prototype badge, and role aware links driven by the active mock persona. Guest visits use the existing `PrototypeGate` sign in required view. Existing placeholder routes at `/seller` and `/seller/dashboard` become real prototype screens.

**Persona model**: reuse `prototypePersonaOptions`. Seller owner sees every seller area. Seller staff sees only areas matching their mock shop role. CareU shop staff sees the first party shell with first party labels and no third party payout or seller commission views. The persona is display state only and is never an access control decision on the server.

**Mock layer**: extend `lib/mock/seller/`, `lib/mock/shops/`, `lib/mock/orders/`, and `lib/mock/platform/` only where a journey needs a new getter or field. Keep stable IDs and explicit references to shop, listing, variant, shipment, and persona IDs from spec 0004. All money stays integer BDT in `number` fields for display, formatted through the existing money helpers. Pending policy values such as commission rates, return windows, and payout thresholds are labeled as unconfirmed in the UI, never shown as approved policy.

**Browser stores**: versioned Zustand stores under `lib/store/seller/` for drafts and review actions that must survive navigation and refresh. Follow the existing pattern of manual rehydration, normalized merge, selectors, and persona reset. Reset all seller stores when the active mock persona changes so one persona never sees another persona state. Never put auth tokens or real personal data in these stores.

**Scenarios**: every list and detail surface supports the shared `default`, `empty`, `loading`, `error`, and `success` states from spec 0004. Scenario query values that are unknown fall back to default.

**Shortcuts and navigation**: register each new seller route and its key scenarios in `prototypeJourneyShortcuts`. Every shortcut for a built seller route has status available and a suggested seller persona.

**Translation and metadata**: all user facing strings go through next-intl in both `en` and `bn`. Seller areas are private surfaces and carry noindex metadata. No public sitemap entry is added for them.

## Requirements

**User stories**:

1. As a product reviewer, I want to walk all five seller journeys with mock personas so that I can approve the seller experience before backend wiring.
2. As a reviewer checking policy, I want staff and CareU views to match the recorded role boundaries so that separation is visible in the prototype.
3. As a developer, I want one shared shell, mock contract, and store pattern so that each child journey builds without reinventing foundations.

**Acceptance criteria** (the cross child contract, each criterion is independently checkable):

1. **AC-1**: A shared seller shell provides locale aware navigation and visibly changes with the active mock persona, with owner, staff, and CareU first party views.
2. **AC-2**: The mock contracts in `lib/mock/seller/` and related domains are extended only where a child journey needs a new field or getter, and keep stable cross domain references from spec 0004.
3. **AC-3**: Seller drafts and review actions persist in versioned browser stores with manual rehydration and reset cleanly when the active persona changes.
4. **AC-4**: A guest visiting any seller surface sees the existing sign in required prototype gate, and no seller store leaks state across personas.
5. **AC-5**: All seller surfaces use next-intl strings, integer BDT money, noindex metadata, and clearly unconfirmed labels for pending policy values.
6. **AC-6**: Every child journey and its key scenarios are reachable from the prototype switcher and expose default, empty, loading, error, and success states where applicable.

## Decision

**Chosen option**: One umbrella spec with five child specs, reusing the accepted mock and prototype foundations, with browser stores for reviewer state.

This is a build structure decision, not a new technology choice. The children share a contract but remain independently buildable and verifiable. No tool, provider, or setup choice is introduced here.

**Implementation skills**: `zustand-persist-state` (project skill, `.agents/skills/zustand-persist-state/`) for versioned stores and rehydration guards · `nextjs-zustand` (project skill, `.agents/skills/nextjs-zustand/`) for App Router store boundaries and selectors

## Feature design

**Data model sketch**:

The target is UI oriented mock data, not Prisma models. No migration is created by this umbrella or any child. Existing types are reused from spec 0004.

| Entity | Current source | Extension needed | Relationships |
|---|---|---|---|
| `MockPersona` and persona options | `lib/mock/identity/`, `lib/prototype/config.ts` | Mock shop role label for seller staff personas | Persona 1 to 0..1 shop scope |
| `MockShop` | `lib/mock/shops/types.ts` | Review and status summary fields for shop management | Shop 1 to 0..N listings, shipments, staff, payouts |
| `MockSellerApplication` | `lib/mock/shops/types.ts` | Type specific field set, submission history, rejection reason | Application N to 1 applicant persona, 1 to N document refs |
| `MockSellerStaff` | `lib/mock/shops/types.ts` | Shop role and invitation state detail | Staff N to 1 shop, N to 1 persona |
| `MockInventoryView` | `lib/mock/seller/types.ts` | Low stock threshold display and movement notes | Inventory N to 1 listing variant and shop |
| `MockPayout`, `MockSettlement`, `MockCommissionSummary` | `lib/mock/seller/types.ts` | Eligibility status labels and unconfirmed rate labels | Money views N to 1 shop and optional order |
| `MockOrder`, `MockShipment`, `MockOrderItem` | `lib/mock/orders/` | Seller side filtering and fulfillment step labels | Shipment N to 1 shop, N to 1 order |
| `MockSupportCase` | `lib/mock/support/` | Seller side case list and reply view | Case N to 0..1 order and shop |
| Seller draft store records | new in `lib/store/seller/` | Draft application, listing draft, staff invitation, stock adjustment, and support reply records | Each store record N to 1 active persona id and shop id |

**State transitions**:

No persistent business state machine is implemented. Status values on mock records are representative views only. Transitions are simulated in the browser stores for reviewer actions such as submit application, save listing draft, invite staff, adjust stock, and reply to a case. Every simulated transition is reversible by persona reset and writes nothing outside browser storage.

**API surface**:

No HTTP endpoints are added. The interface is typed mock getters, shared layout components, and browser stores.

| Surface | Kind | Key inputs | Key outputs | Access | Key errors or states |
|---|---|---|---|---|---|
| Seller mock getters | sync functions in `lib/mock/seller/` and related domains | optional `scenario`, `shopId`, persona id, id | typed records and lists | prototype UI only, no network | unknown id returns not found, unknown scenario falls back to default |
| Seller shell layout | React server component with client persona aware navigation | children, active persona from shared session | locale aware seller navigation and content | prototype only | guest shows sign in required gate |
| Seller draft stores | versioned Zustand stores under `lib/store/seller/` | draft patch, persona id, shop id | persisted draft and actions | browser only | invalid stored data resets to defaults, persona change clears scope |
| Prototype shortcut config | typed static config in `lib/prototype/config.ts` | none | grouped seller shortcuts and scenarios | prototype only | planned routes resolve to a clear not built view |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Render seller navigation | Persona label, shop label, role label, allowed links | Active persona id from `usePrototypeSession()` resolved against `prototypePersonaOptions` and `MockPersona` |
| Render status and history screens | Application, shop, listing, shipment, payout, and case statuses | Status fields on fixtures in `lib/mock/`, extended only where a child needs a new label |
| Render money | Prices, subtotals, payout and commission amounts | Integer BDT fields on `lib/mock` fixtures and existing money helpers for display |
| Show pending policy values | Rate labels, return window labels, payout threshold labels | Explicit unconfirmed placeholder labels in fixture data, never an invented approved value |
| Persist reviewer drafts | Draft fields, step, and persona scope | Versioned Zustand store with manual rehydration and persona reset |
| Build scenario states | Empty, loading, error, success views | Shared `MockScenario` contract from spec 0004 plus per child scenario helpers |
| Set metadata | noindex and locale alternates | Route level metadata in each child route using the existing metadata base |

**Key invariants**:

1. No Prisma query, API call, real auth check, or real payment, stock, or payout effect exists in any seller surface.
2. Prototype persona and role labels are display state only, never a server access boundary.
3. All money is integer BDT and historical looking amounts are snapshots in fixtures, never recomputed with current rates.
4. Pending policy values are visibly unconfirmed and no category commission rate, return window, or payout threshold is invented.
5. CareU first party views never show a third party seller commission, seller balance, or seller payout liability.
6. Seller stores are scoped by persona id and shop id and reset on persona change.
7. Every public looking label is translated in `en` and `bn`, and seller routes are noindex.

**Security model**:

Seller data here is mock only, so no protected backend operation is added. The sign in required gate is a policy rehearsal, not enforcement. Private document and proof of delivery views show placeholder labels and controlled access wording with no real file URL, no upload, and no signed link. Real server side ownership checks belong to later backend wiring features 25 onward.

**Configuration required**:

No new environment variables or third party credentials are required.

**Critical test scenarios**:

1. Happy path: a reviewer selects a seller owner persona and moves from application to earnings through all five journeys with stable shop and order references, verifies **AC-1**, **AC-2**, **AC-6**.
2. Failure case: a corrupted seller store or unknown scenario falls back to defaults without leaking another persona state, verifies **AC-3**, **AC-4**.
3. Auth and policy: a guest sees the sign in required gate, staff see only scoped links, and CareU staff see no third party payout views, verifies **AC-1**, **AC-4**, **AC-5**.

## Build plan

Build approach: **Facade**. Stand up the shared shell and contracts first, then add one complete journey at a time so each child lands as a reviewable end to end thread in the recorded order.

1. Extend the seller mock contracts, shared seller shell, role aware navigation, and versioned seller stores with persona reset, satisfies **AC-1**, **AC-2**, **AC-3**.
2. Build child 13, seller entry and onboarding, satisfies **AC-4**, **AC-5**, **AC-6**.
3. Build child 14, seller dashboard and shop management, satisfies **AC-1**, **AC-4**, **AC-6**.
4. Build child 15, seller catalog, listings, and inventory, satisfies **AC-2**, **AC-5**, **AC-6**.
5. Build child 16, seller orders, fulfillment, and delivery, satisfies **AC-2**, **AC-5**, **AC-6**.
6. Build child 17, seller earnings, payouts, and support, satisfies **AC-5**, **AC-6**.
7. Register all seller shortcuts and run a bilingual, integer BDT, noindex, and no backend boundary pass, satisfies **AC-4**, **AC-5**, **AC-6**.

## Consequences

**Positive**:

1. One shared shell and mock contract make the five journeys feel like one product instead of five isolated demos.
2. Child specs keep each journey small enough to build and review on its own.
3. Reusing spec 0004 and 0005 decisions avoids relitigating settled questions.

**Negative / tradeoffs**:

1. Shared files mean the five children are best built sequentially, not in parallel.
2. Browser stores add hydration and reset work that later wiring must replace with server state.
3. A mock first party boundary only rehearses policy and can drift from the real rules if later wiring ignores it.

**Neutral**:

1. No schema change, migration, environment variable, or new dependency is introduced by this umbrella.
2. The children are prototype only and will be superseded by backend wiring features 25 onward.

## Follow-up

1. [ ] Add the Zustand conventions to project context. The client persistence rules belong in a new `lib/store/AGENTS.md` with a one line pointer in root `AGENTS.md`, since they apply only to that area.
2. [ ] Replace the hard coded commission rate labels `8%` and `10%` in `lib/mock/seller/index.ts` with clearly unconfirmed placeholders so no pending rate is presented as policy.
3. [ ] Keep `prototypeJourneyShortcuts` and route level gates current as each child lands.
4. [ ] Replace all prototype gates and browser stores with real server enforced access and state in backend wiring features 25 onward.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
