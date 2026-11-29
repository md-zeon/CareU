# 0017. Platform orders, payments, COD, and delivery operations journey, rationale

## Context

CareU needs a reviewable admin experience for the operations that sit between a placed order and a delivered shipment. The project is in the Facade phase, so screens are expected to feel real on mock data while database writes, real authorization, payment handling, and courier calls stay deferred until the UI is approved. The admin shell, overview, seller and listing moderation, and catalog operations journeys already establish the layout, noindex behavior, prototype personas, queue and detail patterns, and versioned browser store conventions this journey should reuse.

The rules around this part of the workflow are unusually easy to get wrong. Payment status, fulfilment status, and cash on delivery status are separate concerns. A browser redirect is not proof of payment. CareU owns the entire cash on delivery workflow and sellers never collect, remit, or reconcile cash. A cash shortage is an open review item until an explicit and evidenced adjustment resolves it. Delivery charges and who bears them, return and refund windows, payout cadence, and any rate or threshold are still pending approval. Money is integer BDT poisha and no tax is applied at launch. A prototype that quietly invents a policy or implies seller cash handling would be read as approved behavior and would have to be undone later.

Without a decision, a builder would have to choose the work areas, the mock records, the payment and cash states, the delivery actions, and the role boundaries by guesswork. That would produce screens that look finished but cannot be trusted in review or safely replaced when backend wiring starts.

## Options considered

### Option 1: Full mock facade under `/admin/orders`

Build a dedicated operations hub and four work areas for orders, payments, cash on delivery, and delivery. Use typed mock fixtures, one versioned Zustand store, zod action schemas, a persona scope map, and local activity events. No HTTP call, Prisma query, payment call, or courier call.

**Pros**:

- Matches the Facade approach and the sibling admin specs.
- Gives one coherent review path from order snapshots to proof of delivery.
- Keeps payment, fulfilment, and cash status separate in both data and screen language.
- Reuses the shell, switcher, noindex metadata, queue pattern, and store conventions already accepted.
- Keeps pending policy values labeled so nothing looks approved.

**Cons**:

- State resets when the persona changes, so long review sessions lose edits.
- Simulated actions do not prove real callback verification, concurrency, or idempotency.
- Strict role separation costs extra no access states and scope wiring.

### Option 2: Wire real order and payment writes now

Use the existing Prisma schema to persist orders, payments, cash records, and delivery assignments behind these screens, with real permission checks and audit rows.

**Pros**:

- Screens would operate on real records immediately.
- Callback verification, reconciliation, and concurrency could be tested against the database.

**Cons**:

- Breaks the approved Facade phase and pulls backend wiring forward without UI approval.
- Forces pending delivery, refund, and payout policies into code before they are confirmed.
- Makes review changes expensive because each screen edit becomes a schema and migration change.

### Option 3: One combined workbench route

Put every task in tabs on a single `/admin/orders/workbench` page and keep changes in component state.

**Pros**:

- Fewer routes and one component tree to navigate.
- Faster to click between tasks during a demo.

**Cons**:

- Deep client state makes direct links and scenario states harder to reproduce.
- One page becomes crowded with four different data shapes and status sets.
- Diverges from the queue and detail pattern already accepted in moderation and catalog operations.

### Option 4: Reuse seller order screens with admin labels

Extend the seller order and fulfilment prototype with a few admin screens instead of creating a separate operations area.

**Pros**:

- Less new UI because seller shipment detail already shows order lines and status history.
- Reviewers can compare seller and platform views side by side.

**Cons**:

- Seller screens are scoped to one shop, while platform operations must see all shops and sellers.
- Cash on delivery, payment reconciliation, and delivery assignment need admin only actions that would blur the seller boundary.
- The admin shell would still need its own hub and routes, so the saving is small.

## Rationale

The Facade build approach is the deciding force. Scope feature 21 asks for a believable operations journey on mock data, and the repository already contains the shell, personas, moderation store, catalog store, and i18n structure needed to build it without new infrastructure. Option 1 is the only choice that proves the full path from order snapshots through payment and cash on delivery to delivery proof inside that boundary. Option 2 would turn unapproved policies and unverified payment behavior into real database effects before the UI has been accepted, which is the exact failure the Facade phase exists to prevent.

Option 3 was rejected because reproducible scenario links and distinct queues matter more than demo convenience. The moderation and catalog journeys already use queue, detail, and URL state, so reviewers and builders share one pattern. Option 4 was rejected because platform work spans all shops while seller screens are scoped to one shop, and adding finance or delivery assignment actions to seller views would weaken the CareU cash ownership boundary.

Several small calls were settled here rather than left open. A separate operations store was preferred over extending the moderation store because the two journeys have different records, actions, and persona rules, and a shared store would make resets and scope leaks harder to reason about. Stable prefixed ids and URL bound scenario, status, filter, and page values were chosen for the same reason the moderation queue uses them: direct links stay reproducible and tests can point at the same records. Displayed values come from fixtures plus the active prototype persona, with reasons and references from validated form input. That keeps the prototype deterministic and avoids fake derivation from live catalog or seller records. No References section was requested, so the reasoning stays here and cites internal specs by name rather than external links. These choices favor a review build that is easy to reset, safe to replace, and honest about what is still unconfirmed.

On 2026-11-29 this spec was updated in place after the build landed. The chosen option is unchanged. The update removes capability views that actually belong to the seller shipment journey, separates scenario states from persona no access and not found views, names the message catalog as the source of pending policy badges, and records the uncertain cash on delivery fixture as an open review item instead of a gateway reconciliation case. These corrections keep the contract aligned with what a reviewer can click, so approval does not certify behavior that is not present.

A read only cross check then tested the draft against the source code. It found that the draft named outcomes without always naming the exact contract that produces them. The fixes follow the source files instead of inventing a smaller or cleaner design. The build spec now names the exact enums, result envelope, error codes, message keys, action inputs and outputs, derivation helpers, persona rules, reason code rules, storage key and version, shortcut list, and policy call sites. It also resolves the gaps around reconciled payments, the uncertain cash on delivery fixture, status tabs coming from `buildStatusTabs` rather than the list page, catalog only policy keys, proof confirmation, cash evidence rules, assignee kinds, and the difference between the support persona id and its role key. No backend behavior was approved by that pass. Fee bearer, free delivery threshold, return and refund windows, payout cadence, commission rates, and the real uncertain cash on delivery rule remain unconfirmed.

The cross check also asked whether a simpler option could carry the decision. A single workbench was already rejected because direct links and scenario replay matter here. A smaller contract was rejected because it would stop describing the prototype that exists and would push the builder to guess missing values. No materially simpler option keeps the chosen full mock facade, so the longer contract is the honest choice.

Runtime verification then found one behavior gap. `getRecentOpsActivity` sorted events by the trailing digits of their ids, but generated ids end in a fresh counter that collides with the fixture suffixes, so actions taken in the browser could be pushed out of the hub activity list by seeded events. The fix returns appended events newest first, with a regression test pinning that an appended action outranks seeded activity. This is a display order correction inside the prototype only. It approves no backend rule, and every pending policy in the decision above stays unconfirmed.

## Prototype surfaces reviewed

- Admin shell, area config, persona scope, overview, and noindex conventions from spec 0014.
- Moderation queue, detail, decision, and store patterns from spec 0015.
- Catalog operations fixtures, store, scenario states, and pending policy labels from spec 0016.
- Customer order and tracking views from spec 0011 and checkout state language from spec 0010.
- Seller shipment, fulfilment, cash on delivery, and proof of delivery views from spec 0013.
- Existing platform mocks in `lib/mock/platform-admin/` and existing admin stores in `lib/store/admin/`.
- Prototype personas and switcher in `lib/prototype/config.ts` and `lib/prototype/session.tsx`.
- Integer BDT helpers in `lib/money/` and message catalogs in `lib/i18n/messages/`.
