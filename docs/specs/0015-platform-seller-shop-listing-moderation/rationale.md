# 0015. Platform seller, shop, and listing moderation journey, rationale

## Context

Scope feature 19 asks for a complete clickable admin journey over seller applications, shop approvals and status, listing review and moderation, and trust actions. The project is in the Facade prototype phase, so the screens must look and behave like the real system while using mock records only. Spec 0014 already delivered the admin shell, the overview, and a placeholder landing for this area. Spec 0013 established seller application, shop, listing, and staff fixtures with stable ids that the admin side should reference rather than copy.

The recorded marketplace rules shape the design. Rejected applicants can correct and resubmit. Sellers may pause a shop and admins may suspend one, with existing orders and settlements continuing. Trusted seller status is granted and revoked by admins. Sensitive admin and trust actions must be reasoned and auditable in the real system. Seller verification documents are private records with controlled access. Commission rates, return windows, payout thresholds, and record retention periods are still pending, so the prototype must not present invented values as approved policy.

The forces favour one shared review contract over several bespoke screens. A reviewer needs to see evidence, reason, history, and outcome for every subject type. A developer needs a small addition to the existing mock and prototype patterns, not a new backend. Real authorization, audit logs, and private file serving are explicitly deferred to backend wiring features 25 and 28.

## Options considered

### Option 1: Expand the existing area landing with inline sections

Keep the single `/admin/sellers` landing from spec 0014 and add status chips plus inline action buttons for applications, shops, listings, and trust.

**Pros**:

- Shortest path to a believable screen, with no new routes or store.
- Easy to reach from the admin shell and overview links.

**Cons**:

- No room for type specific evidence, document placeholders, or a readable history trail.
- Role separation and decision validation become hard to show and verify.
- A reviewer cannot complete the queue to detail to decision flow the scope asks for.

### Option 2: Dedicated subroutes with typed review records and a persona scoped store

Add four queues and detail views under `/admin/sellers`, typed review entities under `lib/mock/platform-admin/`, one versioned browser store under `lib/store/admin/`, and shared decision and history components.

**Pros**:

- Gives every flow the same evidence, reason, history, and outcome contract.
- Reuses spec 0013 subject ids and spec 0014 shell and gates, so drift stays low.
- Makes persona boundaries and terminal decisions visible and checkable without real auth.

**Cons**:

- More screens and state coverage than a single landing page.
- Browser decisions do not change seller screens, so cross journey impact must be explained.
- Store based role visibility can drift from real RBAC if backend wiring ignores it.

### Option 3: One generic moderation case workspace with real server actions on mock data

Model every subject as one generic case, render one workspace with a side list and detail panel, and mutate module level fixtures through server actions.

**Pros**:

- One entity and one screen pattern for all governance work.
- Server actions rehearse the eventual mutation boundary more closely.

**Cons**:

- A generic case loses the type specific evidence that application, shop, and listing reviews each need.
- Module level fixture writes do not survive a reload and blur the Facade boundary.
- It introduces server mutation surface before the real data and audit model is designed.

## Rationale

Option 2 fits the confirmed Facade approach and the existing codebase. Spec 0014 already owns the shell and the placeholder area, spec 0013 owns the seller fixtures, and specs 0004 and 0005 own the state, scenario, and persona patterns. Extending those contracts gives a reviewer a complete governance journey without inventing infrastructure. Option 1 is faster but cannot carry evidence, reasons, or history well enough to verify the recorded rules. Option 3 looks closer to the future system but spends effort on a mutation boundary that this phase deliberately defers.

The engineer chose pagination controls where a bounded table without paging was recommended. Pagination is included with URL bound page state, a fixed page size of 10, and a default fallback to page 1. The tradeoff is extra query state that backend wiring must reproduce, but it matches the browse journey pattern and keeps a realistic queue reviewable. Reason codes, terminal records, and append only events were accepted without change because they are the smallest way to rehearse the audit rules that later wiring must enforce.

Prototype role visibility is deliberately display state only. The persona map follows spec 0014, keeps trust power with platform admin, keeps support read only, and hides the area from finance. That separation matters because support and financial operations are kept apart in the recorded rules. Real checks, private document access, and audit records remain non negotiable in backend wiring, and the spec states this explicitly so no reviewer mistakes the prototype gate for an access boundary.
