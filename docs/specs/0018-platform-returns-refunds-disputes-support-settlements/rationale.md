# 0018. Platform returns, refunds, disputes, support, and settlements journey, rationale

## Context

> ⚠️ Premise note: This topic spans six adjacent work areas. The scope row names them as one Phase 3 prototype feature and the chosen thread needs them together, so this spec treats them as one Facade journey. Backend wiring for refunds, disputes, support, and settlements stays in later features and keeps its own decisions.

The platform needs a believable way to review what happens after a sale. Customers need a way to ask for a return from an order they own. Platform staff need to inspect returns, decide refunds, understand disputes, answer support cases, judge seller eligibility, and operate payout batches. These are connected in a reviewer's mind even though they are separate duties in the real system.

The project is in the Facade phase. The approved build order makes the whole product look and feel real on mock data first, then wires the real system after UI approval. That means this spec must not introduce Prisma writes, real authorization enforcement, payment calls, payout transfers, courier calls, email sends, or real audit rows. Existing specs already define the domain model, role model, money primitives, and the operations prototype pattern that this journey should follow.

Financial and personal records are sensitive. Refund amounts, payout destinations, dispute explanations, evidence labels, and support messages must stay in typed mock fixtures or local browser state. The prototype is a rehearsal, not an access boundary. Real server side authorization, append only audit records, idempotent money handling, and access controlled evidence belong in the later backend wiring work.

Many business values are still unconfirmed. Return windows, refund limits, return shipping cost, cash on delivery refund methods, payout cadence and minimums, commission rates, and tax treatment cannot be guessed. The prototype must show them as pending markers, while keeping the confirmed boundaries visible: CareU owns cash on delivery, sellers never collect or remit cash, first party sales never create seller balance or payout liability, and an unresolved dispute blocks only the affected seller.

## Options considered

### Option 1: One Facade journey with a shared return fixture and persona local overlays

Build one hub and six work areas on a typed mock contract. Seed one return fixture that both customer and admin views resolve by stable id. Keep review decisions in a versioned admin store and customer drafts in a separate versioned store, with persona reset and fallback to the seeded fixtures. Use schema aligned states and local reasoned actions.

**Pros**:

- Gives the reviewer one connected return to payout thread while keeping finance and support work visibly separate.
- Reuses the existing admin shell, operations primitives, prototype gate, switcher, and store conventions.
- Leaves every real financial and authorization effect out of the prototype.

**Cons**:

- The customer to admin handoff is a shared fixture illusion rather than a real queue update across users.
- Two stores and persona resets must stay consistent or one persona can see another persona's overlay.
- Six work areas make the build larger than a single screen prototype.

### Option 2: Money only prototype with links out to case records

Build refunds, seller balances, and payouts only. Show disputes and support cases as read only links from money records.

**Pros**:

- Smaller surface and fewer screens to review and maintain.
- Keeps the money thread as the main focus.

**Cons**:

- Does not satisfy the scope row, which names returns, disputes, and support as part of this journey.
- Breaks the reviewer's ability to see how a dispute blocks only one seller before a payout is approved.
- Leaves the support and finance separation unrehearsed.

### Option 3: One generic review action over existing mocks

Add no new named entities. Use one generic review action keyed to an entity type and id, reading all details from current support, seller money, and operations fixtures.

**Pros**:

- Fewest new types and the smallest mock layer.
- Fast to assemble for a static review.

**Cons**:

- Hides the distinct lifecycle of returns, refunds, disputes, support cases, and payouts behind one weak record.
- Makes the later backend wiring less useful because the mock vocabulary does not match the schema.
- Weakens the value sourcing for reasons, references, and eligibility impact.

### Option 4: Separate spec per work area

Design each of the six areas as its own spec and build them independently.

**Pros**:

- Keeps each decision small and easy to review.
- Allows each area to have its own queue, state machine, and acceptance criteria.

**Cons**:

- Loses the connected thread the scope row and reviewer want.
- Creates six sets of shared shell, store, and message conventions with a real risk of drift.
- Delays the point where the reviewer can judge the whole post sale experience.

## Rationale

One Facade journey fits the current project stage better than splitting the work. Scope feature 22 describes a single Phase 3 prototype with six adjacent areas, and the chosen main thread needs a return to flow into refund, dispute impact, balance, and payout. Building them together gives the reviewer a single path to approve. Backend wiring remains separate, so this choice does not pre decide how the production services will be split.

The shared return fixture is the smallest honest way to connect the customer panel and admin detail without adding real accounts or cross user persistence. The customer draft stays under the customer persona, and the admin overlays stay under the admin persona. Both resolve the same stable id. That avoids leaking one persona's local state into another while still showing the handoff the reviewer needs.

Schema aligned states and typed fields were chosen because this prototype feeds a later backend slice. A reviewer can see familiar states such as `REQUESTED`, `UNDER_REVIEW`, `PROCESSING`, `PARTIAL`, and `BLOCKED`, and the later wiring gains a stable vocabulary. This is more work than a generic review action, but it prevents a rewrite when real refunds and payouts arrive.

Separation of duties drove the role map and the derived eligibility rule. Finance approves money actions, customer support resolves cases and disputes, and other platform roles get no access. An unresolved dispute blocks only the affected shop and items. These rules are already confirmed in the project, so the prototype rehearses them exactly. CareU first party shops are excluded from seller balance and payout views for the same reason.

Pending values stay as markers because the project record says they are pending. No sample deadline, refund cap, delivery charge, payout threshold, or commission rate is allowed. This keeps the prototype useful for judging flow and layout without creating an unofficial policy that later implementation might copy by accident.
