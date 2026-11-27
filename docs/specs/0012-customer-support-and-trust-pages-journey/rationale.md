# 0012. Customer support and trust pages journey, rationale

## Context

This is the last journey in Phase 1 of the UI prototype. Journeys 6 to 11 already cover discovery, browse, product, cart, checkout, and account. The account tracking screen ends with a clearly labeled support placeholder that points at a support page, so this journey is the natural place to make that link real. The shared storefront footer is still a stub, and public routes so far have no sitemap, robots file, or metadata base.

The product rules put a hard constraint on this work. The platform must support returns, refunds, disputes, and COD processes, but the actual policy values are still pending. Return windows, refund limits, delivery charges, payout cadence, and retention periods are explicitly undecided in the project guide. Writing sample values into help or legal copy would let a prototype guess become a perceived promise. The content design therefore has to show capability and mark the gaps.

There is also a conflict in the recorded build approach. Root AGENTS.md describes Tracer Bullet, while the scope header describes Facade and every Phase 1 sibling is a UI prototype on mock data. The engineer confirmed Facade for this feature, so the build plan leads with visible screens and defers backend wiring.

The existing code already gives this journey anchors. Spec 0004 provides layout primitives, state blocks, and local placeholder assets. Spec 0005 provides the prototype persona gate and switcher. Spec 0008 added trust fixtures for support cases, returns, and disputes. Spec 0011 added order and shipment views plus the support link placeholder. Nothing here needs a new schema, service, or credential.

## Options considered

### Option 1: Public content plus a gated mock intake journey on a single support contract

Build a support hub, article pages, and policy pages for anyone, then gate contact intake and case screens behind the customer prototype persona. Use one typed mock module and one persona keyed draft store, and finish the public routes with full metadata and crawl rules.

**Pros**:
- Makes the tracking placeholder lead to a real flow while keeping public content crawlable.
- Reuses the existing gate, primitives, fixtures, and money helpers with no new infrastructure.
- Gives later backend wiring one clear contract to replace.

**Cons**:
- Replacing the stub footer touches every storefront page.
- Intake and ownership stay simulated, so reviewers can mistake them for real support handling.

### Option 2: Read only pages with no intake

Build only help, FAQ, and policy pages, and keep the tracking placeholder as it is.

**Pros**:
- Smallest amount of work and no store or form validation to maintain.
- No risk of implying a support workflow that does not exist yet.

**Cons**:
- Leaves the delivered account journey with a dead end on a delivery exception.
- Does not exercise case ownership, which real wiring will need.

### Option 3: Single support hub with client side tabs

Keep help, contact, and cases on one route and switch between them with tabs.

**Pros**:
- Fewer routes and one place to review the whole journey.

**Cons**:
- Article and policy URLs become hard to link, index, and keep canonical.
- Confuses public content with gated screens in one surface, which weakens both the SEO story and the gate story.

### Option 4: Tracer Bullet slice through real layers

Stand up one real end to end thread with server side case storage, real validation, and real authorization before thickening the UI.

**Pros**:
- Produces production behaviour early and tests the ownership model against a real database.

**Cons**:
- Breaks the confirmed UI first phase and needs backend work that the roadmap defers until after UI approval.
- Forces policy values into code before the business has confirmed them.

## Rationale

Option 1 fits the actual forces. The account journey already promises a support path, so a read only option would leave a broken thread at the exact moment a customer needs help. The project is in a Facade phase where screens and states are the deliverable, so a Tracer Bullet slice would spend effort on backend pieces the roadmap explicitly defers.

Separate routes win over tabs because the public pages need unique titles, canonical URLs, language alternates, and sitemap entries. A tabbed hub would make those pages hard to index and would blur the line between content anyone can read and screens that need the customer persona. That line also protects the prototype from showing one persona's cases to another.

The mock module and persona keyed store follow every sibling journey, so a later build can replace `lib/mock/support` and the store actions without rewriting page components. Keeping pending values as explicit markers follows the rule that capabilities are confirmed but policy values are not. It also makes the unresolved decisions visible to reviewers instead of hiding them in plausible looking copy.
