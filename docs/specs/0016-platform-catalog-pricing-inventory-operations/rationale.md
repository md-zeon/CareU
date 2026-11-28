# 0016. Platform catalog, pricing, and inventory operations journey, rationale

## Context

CareU needs a reviewable admin experience for its own catalogue before it commits to backend wiring. The project is in the Facade phase, so screens are expected to feel real on mock data while database writes, real authorization, and integrations stay deferred until the UI is approved. The admin shell, overview, and seller and listing moderation journeys already establish the layout, noindex behavior, prototype personas, and versioned browser store patterns this journey should reuse.

The operations themselves touch rules that are still open. Commission rates per category, return windows, and delivery cost ownership are not approved. CareU first party sales never carry a third party seller commission, and no tax is applied at launch. Money is integer BDT poisha, stock cannot go below zero, there are no backorders, and launch uses one CareU stock location. A prototype that quietly invents a rate or a tax charge would be read as an approved policy and would have to be undone later.

The existing `/admin/catalog` route is only a generic Phase 3 landing. Without a decision, a builder would have to choose the work areas, the mock fields, the stock rules, and the role boundaries by guesswork. That would produce screens that look finished but cannot be trusted in review or reused when backend wiring starts.

## Options considered

### Option 1: Full mock facade under the existing catalog area

Build a dedicated operations hub and four work areas under `/admin/catalog`, backed by one versioned Zustand store, zod schemas, seeded mock fixtures, and a persona scope map. No HTTP call, Prisma query, or real audit write.

**Pros**:
- Matches the Facade approach and the sibling admin specs.
- Gives one coherent review path for category, price, receipt, stock, and alert work.
- Reuses the shell, switcher, noindex metadata, and store patterns already accepted.
- Keeps pending policy values labeled so nothing looks approved.

**Cons**:
- State resets when the persona changes, so long review sessions lose edits.
- Stock and price behavior is simulated, so concurrency and idempotency are not proven here.
- Strict role separation costs extra no access states and scope wiring.

### Option 2: Wire real catalog and stock writes now

Use the existing Prisma schema to persist categories, prices, receipts, and stock movements behind these screens, including real permission checks and audit rows.

**Pros**:
- Screens would operate on real records immediately.
- Concurrency and stock invariants could be tested against the database.

**Cons**:
- Breaks the approved Facade phase and pulls backend wiring forward without UI approval.
- Forces a commission rate and stock policy decision before those policies are confirmed.
- Makes review changes expensive because each screen edit becomes a schema and migration change.

### Option 3: One combined workbench route

Put every task in tabs on a single `/admin/catalog/workbench` page, using client state instead of separate routes.

**Pros**:
- Fewer routes and one component tree to navigate.
- Faster to click between tasks during a demo.

**Cons**:
- Deep client state makes direct links and scenario states harder to reproduce.
- A single page becomes crowded with four different data shapes.
- Diverges from the queue and detail pattern already accepted in moderation.

### Option 4: Add a separate top level inventory area

Give inventory its own admin area and navigation entry beside catalog, then link from catalog pricing to stock screens.

**Pros**:
- Makes inventory easier to find for an operations reviewer.
- Leaves room for a larger stock surface later.

**Cons**:
- Adds a fifth Phase 3 area that is not in the scope map for this journey.
- Splits the full loop across two areas and weakens the single journey review.
- Needs more shell and scope config changes than the work inside catalog requires.

## Rationale

The Facade build approach is the deciding force. Scope feature 20 asks for a believable operations journey on mock data, and the repository already contains the shell, personas, moderation store, and i18n structure needed to build it without new infrastructure. Option 1 is the only choice that proves the full category to alert loop inside that boundary. Option 2 would turn an unapproved policy into a database behavior before the UI has been accepted, which is the exact failure the Facade phase exists to prevent.

Option 3 was rejected because reproducible scenario links matter more than demo convenience. The moderation journey already uses queue, detail, and URL state, so reviewers and builders share one pattern. Option 4 was rejected because it adds a scope change for navigation only. Inventory remains a work area inside catalog for this journey, and the follow-up keeps the door open for branch and company operations later.

Several small calls were settled here rather than left open. Filters, sorting, and pagination come from URL query values because that is the existing moderation pattern and it keeps direct links stable. Identifiers are stable and prefixed so scenarios and tests can point at the same records. Thresholds live on each variant because the reviewer needs to see why one item alerts and another does not. Pending values stay as labeled fixture notes because they are needed for believable screens but must never be read as policy. Activity events are visible local history only, so the prototype rehearses an audit trail without claiming a real audit record. These choices favor a review build that is easy to reset and safe to replace during backend wiring.

## Prototype surfaces reviewed

- Admin routes and area config: `app/[locale]/(admin)/`, `lib/mock/platform-admin/areas.ts`, `lib/mock/platform-admin/getters.ts`.
- Admin shell and states: `components/admin/AdminShell.tsx`, `components/admin/AdminAreaView.tsx`, `components/admin/AdminStates.tsx`.
- Moderation store and scope pattern: `lib/store/admin/`, `lib/mock/platform-admin/moderation/`.
- Existing catalog and seller mock fixtures: `lib/mock/catalog/`, `lib/mock/seller/`, `lib/mock/shops/`.
- Prototype personas and switcher: `lib/prototype/config.ts`, `lib/prototype/session.tsx`, `components/prototype/PrototypeAccessSwitcher.tsx`.
- Admin message namespace and noindex metadata: `lib/i18n/messages/`, `app/[locale]/(admin)/layout.tsx`.
